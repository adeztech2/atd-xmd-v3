import { settings } from '../lib/settings.js';
export default {
  name: 'chatbot', category: 'AI', permission: 'admin',
  description: 'AI chatbot replies per chat on/off',
  async execute({ args, jid, reply }) {
    const arg = (args[0] || '').toLowerCase();
    if (arg === 'on' || arg === 'off') settings.setChat('chatbot', jid, arg === 'on');
    await reply(`🤖 Chatbot in this chat: *${settings.chatOn('chatbot', jid) ? 'ON ✅' : 'OFF ❌'}*\nUse .chatbot on/off`);
  },
};
