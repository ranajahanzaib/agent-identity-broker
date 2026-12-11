import { generateKeyPairSync } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const config=resolve(root,'apps/broker-worker/wrangler.jsonc');
const vars=resolve(root,'apps/broker-worker/.dev.vars');
try { await readFile(vars,'utf8'); console.log('Keeping existing local signing key.'); }
catch { const {privateKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}); const jwk=privateKey.export({format:'jwk'}); jwk.kid='broker-local-dev'; await writeFile(vars,`SIGNING_KEY_JWK=${JSON.stringify(jwk)}\nDEMO_MODE=true\n`,{mode:0o600}); console.log('Generated an isolated local ES256 signing key in ignored apps/broker-worker/.dev.vars'); }
const result=spawnSync('pnpm',['exec','wrangler','d1','migrations','apply','broker-db','--local','--config',config],{cwd:root,stdio:'inherit'});
if(result.status!==0)process.exit(result.status??1);
console.log('Local D1 schema is ready. Start dashboard and Workers with pnpm dev.');
