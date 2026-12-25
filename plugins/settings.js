import { settings } from '../lib/settings.js';
export default {
  name: 'settings', category: 'Owner', permission: 'owner',
  description: 'Show bot settings',
  async execute({ jid, reply }) {
    await reply([
      '⚙️ *Settings*',
      `👀 Auto view status: ${settings.get('autoview', false) ? 'ON ✅' : 'OFF ❌'}`,
      `❤️ Auto react status: ${settings.get('autoreact', false) ? 'ON ✅' : 'OFF ❌'}`,
      `🤖 Chatbot (this chat): ${settings.chatOn('chatbot', jid) ? 'ON ✅' : 'OFF ❌'}`,
      '',
      '.autoview on/off  .autoreact on/off  .chatbot on/off',
    ].join('\n'));
  },
};
