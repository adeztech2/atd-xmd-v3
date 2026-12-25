import { config } from '../config.js';
export default {
  name: 'alive', category: 'General', description: 'Check if the bot is online', permission: 'user',
  async execute({ reply }) {
    const up = Math.floor(process.uptime());
    await reply(`✅ *${config.botName}* is online\n⏱️ Uptime: ${Math.floor(up / 3600)}h ${Math.floor(up % 3600 / 60)}m ${up % 60}s`);
  },
};
