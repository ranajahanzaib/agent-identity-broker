import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const environment = process.env.DEPLOY_ENV;
if (!['staging', 'production'].includes(environment ?? '')) {
  console.error('Set DEPLOY_ENV=staging or DEPLOY_ENV=production after configuring that environment.');
  process.exit(2);
}

const brokerConfig = readFileSync('apps/broker-worker/wrangler.jsonc', 'utf8');
if (brokerConfig.includes('local-only-placeholder') || brokerConfig.includes('example.invalid')) {
  console.error('Deployment blocked: replace the broker D1 database ID and example issuer URLs in apps/broker-worker/wrangler.jsonc first.');
  process.exit(2);
}

for (const [directory, config] of [
  ['apps/broker-worker', 'wrangler.jsonc'],
  ['apps/resource-worker', 'wrangler.jsonc'],
]) {
  const result = spawnSync('pnpm', ['exec', 'wrangler', 'deploy', '--env', environment, '--config', config], {
    cwd: directory,
    stdio: 'inherit',
    env: process.env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
