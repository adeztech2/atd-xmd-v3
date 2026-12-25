import { sendMenu } from '../lib/buttons.js';
export default {
  name: 'menu', aliases: ['help', 'commands', 'buttons'], category: 'General',
  description: 'Show button menu', permission: 'user',
  async execute({ sock, jid, msg, commands, args }) {
    await sendMenu(sock, jid, msg, commands, args);
  },
};
