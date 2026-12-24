module.exports = {
  command: ['ping'],
  category: 'General',
  description: 'Check if the bot is online',
  async execute({ reply }) {
    await reply('Pong! A.T.D XMD v3 is online ✅');
  },
};
