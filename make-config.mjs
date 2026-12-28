// Writes push-config.js from the PUSH_URL environment variable, or from .env.
import { readFileSync, writeFileSync } from 'node:fs';

let url = process.env.PUSH_URL;
if (url === undefined) {
  let env = '';
  try { env = readFileSync(new URL('.env', import.meta.url), 'utf8'); }
  catch (e) { if (e.code !== 'ENOENT') throw e; }
  url = env.match(/^\s*PUSH_URL\s*=(.*)$/m)?.[1] ?? '';
}
url = url.trim().replace(/^(["'])(.*)\1$/, '$2');
writeFileSync(new URL('push-config.js', import.meta.url), `// Made by make-config.mjs. Do not edit.\nconst PUSH_URL = ${JSON.stringify(url)};\n`);
console.log(url ? 'push-config.js written' : 'push-config.js written with reminders off (PUSH_URL is empty)');
