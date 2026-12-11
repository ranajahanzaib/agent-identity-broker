const brokerUrl = (process.env.BROKER_URL ?? 'http://localhost:8787').replace(/\/$/, '');
const host = new URL(brokerUrl).hostname.replace(/^\[|\]$/g, '');
if (host !== 'localhost' && host !== '::1' && !host.startsWith('127.')) {
  throw new Error('This example only supports a loopback broker because the demo API has no authentication.');
}

type Json = Record<string, unknown>;

async function request<T extends Json>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${brokerUrl}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  });
  const result = await response.json().catch(() => ({})) as T & { error?: string; reason?: string };
  if (!response.ok) throw new Error(`${response.status} ${result.error ?? result.reason ?? response.statusText}`);
  return result;
}

async function callResource(token: string): Promise<Response> {
  return fetch(`${brokerUrl}/resource/tools/read_document`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ documentId: 'briefing-01' }),
  });
}

async function main(): Promise<void> {
  await request('/api/demo/bootstrap', { method: 'POST', body: '{}' });
  const { runId } = await request<{ runId: string }>('/api/demo/run', {
    method: 'POST',
    body: JSON.stringify({ task: 'Read one synthetic document from the TypeScript example' }),
  });
  try {
    await request('/api/demo/grant', {
      method: 'POST',
      body: JSON.stringify({ runId, scopes: ['documents:read'] }),
    });
    const { token } = await request<{ token: string }>('/api/demo/exchange', {
      method: 'POST',
      body: JSON.stringify({ runId }),
    });

    const allowedRead = await callResource(token);
    if (!allowedRead.ok) throw new Error(`Expected the scoped read to succeed; received ${allowedRead.status}.`);
    const document = await allowedRead.json();

    await request(`/api/v1/runs/${encodeURIComponent(runId)}/revoke`, {
      method: 'POST',
      body: JSON.stringify({ reason: 'typescript_example_complete' }),
    });
    const deniedRead = await callResource(token);
    const denial = await deniedRead.json().catch(() => ({})) as { reason?: string };
    if (deniedRead.status !== 403 || denial.reason !== 'RUN_REVOKED') {
      throw new Error('Expected the read after revocation to fail with RUN_REVOKED.');
    }

    const audit = await request<{ valid: boolean; verified: number }>('/api/v1/audit/verify');
    if (!audit.valid) throw new Error('The local audit chain did not verify.');
    console.log(JSON.stringify({ runId, allowedRead: allowedRead.status, revokedRead: deniedRead.status, denial: denial.reason, auditValid: audit.valid, auditEventsVerified: audit.verified, document }, null, 2));
  } catch (error) {
    await request(`/api/v1/runs/${encodeURIComponent(runId)}/revoke`, {
      method: 'POST',
      body: JSON.stringify({ reason: 'typescript_example_cleanup' }),
    }).catch(() => undefined);
    throw error;
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Example failed.');
  process.exitCode = 1;
});
