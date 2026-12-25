export default {
  name: 'ping', category: 'General', description: 'Check bot response speed', permission: 'user',
  async execute({ reply }) {
    const start = Date.now();
    await reply(`🏓 Pong! ${Date.now() - start}ms`);
  },
};
