// Settings database: JSON file (SETTINGS_FILE), survives restarts
// where the host disk persists. On ephemeral hosts (Render free)
// set SETTINGS_FILE to a persistent disk path if available.
import fs from 'node:fs';
import path from 'node:path';

const file = process.env.SETTINGS_FILE || path.join(process.cwd(), 'data', 'settings.json');
let cache = null;
function load() {
  if (cache) return cache;
  try { cache = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { cache = {}; }
  return cache;
}
function save() {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(load(), null, 2));
  fs.renameSync(tmp, file);
}
export const settings = {
  get(key, fallback = undefined) {
    const v = load()[key];
    return v === undefined ? fallback : v;
  },
  set(key, value) { load()[key] = value; save(); return value; },
  // per-chat boolean toggle, off by default
  chatOn(feature, jid) { return Boolean(load()[`${feature}:${jid}`]); },
  setChat(feature, jid, on) { return settings.set(`${feature}:${jid}`, Boolean(on)); },
};
