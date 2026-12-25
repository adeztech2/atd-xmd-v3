import { settings } from '../lib/settings.js';

const toggle = (key, label) => ({
  name: key, category: 'Owner', permission: 'owner',
  description: `${label} on/off`,
  async execute({ args, reply }) {
    const arg = (args[0] || '').toLowerCase();
    if (arg === 'on' || arg === 'off') settings.set(key, arg === 'on');
    await reply(`${label}: *${settings.get(key, false) ? 'ON ✅' : 'OFF ❌'}*\nUse .${key} on/off`);
  },
});

// Auto view contacts' statuses + optional auto react (off by default).
// Hook is wired in index.js on status@broadcast messages.
export default [toggle('autoview', '👀 Auto view status'), toggle('autoreact', '❤️ Auto react status')];
