#!/usr/bin/env node
import { isIP } from 'node:net';

type Json = Record<string, unknown>;
type Options = Record<string, string | boolean>;

const args = process.argv.slice(2);
const positional: string[] = [];
const options: Options = {};
for (let i = 0; i < args.length; i++) {
  const arg = args[i]!;
  if (!arg.startsWith('--')) positional.push(arg);
  else {
    const [key, inline] = arg.slice(2).split('=', 2);
    if (inline !== undefined) options[key!] = inline;
    else if (args[i + 1] && !args[i + 1]!.startsWith('--')) options[key!] = args[++i]!;
    else options[key!] = true;
  }
}

const [group = '', action = ''] = positional;
const base = String(options.url ?? process.env.BROKER_URL ?? 'http://localhost:8787').replace(/\/$/, '');
const url = new URL(base);
const hostname = url.hostname.replace(/^\[|\]$/g, '');
if (!['localhost', '127.0.0.1', '::1'].includes(hostname) && isIP(hostname) !== 4) {
  throw new Error('This CLI only supports the local demo API, which has no management authentication. Refusing a non-local broker URL.');
}
if (isIP(hostname) === 4 && !hostname.startsWith('127.')) {
  throw new Error('This CLI only supports loopback URLs until management authentication is implemented.');
}

async function request<T extends Json = Json>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  });
  const body = await response.json().catch(() => ({})) as T & { error?: string; reason?: string };
  if (!response.ok) throw new Error(`${response.status} ${body.error ?? body.reason ?? response.statusText}`);
  return body;
}

function print(value: unknown): void {
  if (options.json) console.log(JSON.stringify(value, null, 2));
  else if (Array.isArray(value)) {
    if (!value.length) return console.log('(no records)');
    const rows = value as Json[];
    const keys = [...new Set(rows.flatMap(row => Object.keys(row)))];
    console.log(keys.join('\t'));
    for (const row of rows) console.log(keys.map(key => String(row[key] ?? '')).join('\t'));
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) console.log(`${key}: ${typeof item === 'string' ? item : JSON.stringify(item)}`);
  } else console.log(String(value));
}

async function demo(): Promise<void> {
  await request('/api/demo/bootstrap', { method: 'POST', body: '{}' });
  const run = await request<{ runId: string }>('/api/demo/run', { method: 'POST', body: JSON.stringify({ task: String(options.task ?? 'CLI local demo: read one synthetic document') }) });
  await request('/api/demo/grant', { method: 'POST', body: JSON.stringify({ runId: run.runId, scopes: ['documents:read'] }) });
  const credential = await request<{ token: string; expiresIn: number }>('/api/demo/exchange', { method: 'POST', body: JSON.stringify({ runId: run.runId }) });
  const allowed = await fetch(`${base}/resource/tools/read_document`, { method: 'POST', headers: { authorization: `Bearer ${credential.token}`, 'content-type': 'application/json' }, body: JSON.stringify({ documentId: 'briefing-01' }) });
  if (!allowed.ok) throw new Error(`Allowed read failed: ${allowed.status}`);
  const readResult = await allowed.json();
  await request(`/api/v1/runs/${encodeURIComponent(run.runId)}/revoke`, { method: 'POST', body: JSON.stringify({ reason: 'cli_demo_complete' }) });
  const afterRevoke = await fetch(`${base}/resource/tools/read_document`, { method: 'POST', headers: { authorization: `Bearer ${credential.token}`, 'content-type': 'application/json' }, body: JSON.stringify({ documentId: 'briefing-01' }) });
  const deniedResult = await afterRevoke.json().catch(() => ({})) as { reason?: string };
  if (afterRevoke.status !== 403 || deniedResult.reason !== 'RUN_REVOKED') throw new Error('Post-revocation read was not denied as expected.');
  const evidence = await request<{ valid: boolean; verified: number }>('/api/v1/audit/verify');
  const result = { runId: run.runId, allowedRead: allowed.status, expiresInSeconds: credential.expiresIn, revokedRead: afterRevoke.status, revokedReason: deniedResult.reason, auditValid: evidence.valid, auditEventsVerified: evidence.verified, readResult };
  print(result);
}

async function main(): Promise<void> {
  if (group === 'seed') {
    const seeded = await request('/api/demo/bootstrap', { method: 'POST', body: '{}' });
    return print({ seeded: true, result: seeded, label: 'deterministic local demonstration identities' });
  }
  if (group === 'demo') return demo();
  if (group === 'doctor') {
    const [health, ready] = await Promise.all([request('/health'), request('/ready')]);
    return print({ brokerUrl: base, health, ready, note: 'Local demo only; management authentication and DPoP are not implemented.' });
  }
  if (group === 'login' || group === 'attest') throw new Error(`${group} is unavailable: OIDC login and trusted workload attestation are not implemented.`);
  if (group === 'agents' && action === 'list') return print((await request<{ agents: unknown[] }>('/api/v1/agents')).agents);
  if (group === 'agents' && action === 'register') {
    return print(await request('/api/demo/agents', { method: 'POST', body: JSON.stringify({ name: options.name ?? 'New demo agent', description: options.description ?? '', runtime: options.runtime ?? 'worker' }) }));
  }
  if (group === 'runs' && action === 'create') return print(await request('/api/demo/run', { method: 'POST', body: JSON.stringify({ task: options.task ?? 'Local demo task' }) }));
  if (group === 'runs' && action === 'list') return print((await request<{ runs: unknown[] }>('/api/v1/runs')).runs);
  if (group === 'runs' && action === 'inspect') {
    const rows = (await request<{ runs: Json[] }>('/api/v1/runs')).runs;
    return print(rows.find(row => row.id === options['run-id']) ?? { error: 'RUN_NOT_FOUND' });
  }
  if (group === 'runs' && action === 'revoke') {
    if (!options['run-id']) throw new Error('Use --run-id <id>.');
    return print(await request(`/api/v1/runs/${encodeURIComponent(String(options['run-id']))}/revoke`, { method: 'POST', body: JSON.stringify({ reason: options.reason ?? 'cli_operator_request' }) }));
  }
  if (group === 'delegations' && action === 'list') return print((await request<{ delegations: unknown[] }>('/api/v1/delegations')).delegations);
  if (group === 'tokens' && (action === 'list' || action === 'inspect')) {
    const rows = (await request<{ tokens: Json[] }>('/api/v1/tokens')).tokens;
    return print(action === 'inspect' ? rows.find(row => row.jti === options.id) ?? { error: 'TOKEN_NOT_FOUND' } : rows);
  }
  if (group === 'audit' && action === 'verify') return print(await request('/api/v1/audit/verify'));
  if (group === 'audit' && action === 'search') {
    const rows = (await request<{ events: Json[] }>('/api/v1/audit/events')).events;
    const q = String(options.query ?? '').toLowerCase();
    return print(q ? rows.filter(row => JSON.stringify(row).toLowerCase().includes(q)) : rows);
  }
  throw new Error('Usage: agent-broker <doctor|demo|agents list|agents register|runs list|runs create|runs inspect --run-id ID|runs revoke --run-id ID|delegations list|tokens list|tokens inspect --id JTI|audit search|audit verify> [--json]');
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Command failed.');
  process.exitCode = 1;
});
