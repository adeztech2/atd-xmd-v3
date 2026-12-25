// SESSION_ID format shared with the pair site:
//   ADEZ~<base64 of creds.json, BufferJSON-encoded>
// Never log the session ID or the decoded credentials.
import fs from 'node:fs';
import path from 'node:path';
import { BufferJSON } from '@whiskeysockets/baileys';

export function encodeSessionId(creds) {
  const json = JSON.stringify(creds, BufferJSON.replacer);
  return `ADEZ~${Buffer.from(json, 'utf8').toString('base64')}`;
}

export function decodeSessionId(sessionId) {
  const raw = String(sessionId || '').trim();
  if (!raw.startsWith('ADEZ~')) throw new Error('SESSION_ID must start with ADEZ~');
  const json = Buffer.from(raw.slice(5), 'base64').toString('utf8');
  const creds = JSON.parse(json, BufferJSON.reviver);
  if (!creds?.noiseKey || !creds?.signedIdentityKey) {
    throw new Error('SESSION_ID is invalid or incomplete');
  }
  return creds;
}

// Seed auth/creds.json from SESSION_ID on first boot. If creds already
// exist (WhatsApp rotates them while running), keep the live ones.
export function loadSession(sessionId, authDir) {
  fs.mkdirSync(authDir, { recursive: true });
  const credsPath = path.join(authDir, 'creds.json');
  if (fs.existsSync(credsPath)) return { loaded: false, reason: 'existing-creds' };
  if (!sessionId) return { loaded: false, reason: 'no-session-id' };
  const creds = decodeSessionId(sessionId);
  fs.writeFileSync(credsPath, JSON.stringify(creds, BufferJSON.replacer), { mode: 0o600 });
  return { loaded: true };
}
