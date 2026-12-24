const config = require('../config');

module.exports = {
  command: ['owner', 'creator', 'block', 'unblock', 'join', 'leave', 'restart'],
  category: 'Owner',
  description: 'Owner commands',
  async execute(ctx) {
    const { command, args, reply, sock, jid, isOwner, mentioned } = ctx;
    if (command === 'owner' || command === 'creator') {
      return reply(`🤖 *${config.botName} ${config.botVersion}*\nDev: ${config.ownerName}\nBrand: ${config.brand}\nContact: +${config.ownerNumber}\nhttps://wa.me/${config.ownerNumber}`);
    }
    if (!isOwner) return reply('Owner only.');
    switch (command) {
      case 'block': case 'unblock': {
        const number = (mentioned?.[0] || '').split('@')[0] || (args[0] || '').replace(/\D/g, '');
        if (!number) return reply(`Use: .${command} 2547xxxxxxxx`);
        await sock.updateBlockStatus(`${number}@s.whatsapp.net`, command);
        return reply(`✅ ${command === 'block' ? 'Blocked' : 'Unblocked'} ${number}`);
      }
      case 'join': {
        const code = (args[0] || '').split('/').pop();
        if (!code) return reply('Use: .join https://chat.whatsapp.com/xxxx');
        await sock.groupAcceptInvite(code);
        return reply('✅ Joined the group.');
      }
      case 'leave': {
        if (!jid.endsWith('@g.us')) return reply('Use .leave inside a group.');
        await reply('👋 Leaving this group.');
        return sock.groupLeave(jid);
      }
      case 'restart': {
        await reply('♻️ Restarting bot...');
        setTimeout(() => process.exit(0), 500);
        return null;
      }
      default: return reply('Try .menu');
    }
  },
};
