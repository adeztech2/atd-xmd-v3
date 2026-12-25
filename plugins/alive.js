import { config } from '../config.js';
import { botPicture } from '../lib/buttons.js';
export default {
  name: 'alive', category: 'Main', description: 'Check if the bot is online', permission: 'user',
  async execute({ sock, jid, msg, reply }) {
    const up = Math.floor(process.uptime());
    const text = `✅ *${config.botName}* is online\n⏱️ Uptime: ${Math.floor(up / 3600)}h ${Math.floor(up % 3600 / 60)}m ${up % 60}s`;
    const picture = botPicture();
    if (picture) {
      try { return await sock.sendMessage(jid, { image: picture, caption: text }, { quoted: msg }); }
      catch { /* text fallback */ }
    }
    await reply(text);
  },
};
