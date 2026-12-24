const config = require('../config');
const startedAt = Date.now();

function uptime() {
  const seconds = Math.floor((Date.now() - startedAt) / 1000);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}h ${m}m ${s}s`;
}

module.exports = {
  command: ['alive', 'runtime', 'uptime', 'speed', 'info', 'botinfo', 'rules', 'repo', 'script'],
  category: 'General',
  description: 'Bot information',
  async execute({ command, reply }) {
    const start = Date.now();
    switch (command) {
      case 'alive': return reply(`✅ *${config.botName} ${config.botVersion}* is alive!\nOwner: ${config.ownerName}\nUptime: ${uptime()}`);
      case 'runtime': case 'uptime': return reply(`⏱️ Uptime: ${uptime()}`);
      case 'speed': return reply(`⚡ Speed: ${Date.now() - start}ms`);
      case 'info': case 'botinfo': return reply(`🤖 *${config.botName}*\nOwner: ${config.ownerName}\nVersion: ${config.botVersion}\nType .menu for commands`);
      case 'rules': return reply('📜 *Bot Rules*\n1. No spam\n2. No abuse\n3. Respect group admins\n4. Have fun!');
      case 'repo': case 'script': return reply('This bot was built for Arnold by ADEZ AI ASSISTANT. Type .menu to see commands.');
      default: return reply('Try .menu');
    }
  },
};
