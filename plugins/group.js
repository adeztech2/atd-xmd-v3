const store = require('../lib/store');

function targetJid(ctx) {
  const number = (ctx.args[0] || '').replace(/\D/g, '');
  if (ctx.command === 'add' && number) return `${number}@s.whatsapp.net`;
  if (ctx.mentioned?.length) return ctx.mentioned[0];
  if (ctx.quotedParticipant) return ctx.quotedParticipant;
  return number ? `${number}@s.whatsapp.net` : null;
}

async function groupContext(ctx) {
  if (!ctx.isGroup) { await ctx.reply('This command works in groups only.'); return null; }
  const metadata = await ctx.sock.groupMetadata(ctx.jid);
  const participants = metadata.participants || [];
  const isAdmin = (jid) => participants.some((p) => p.id === jid && (p.admin === 'admin' || p.admin === 'superadmin'));
  return { metadata, participants, senderAdmin: isAdmin(ctx.sender) || ctx.isOwner, botAdmin: isAdmin(ctx.botJid) };
}

module.exports = {
  command: ['groupinfo', 'tagall', 'hidetag', 'kick', 'promote', 'demote', 'add', 'link', 'grouplink', 'revoke', 'setname', 'setdesc', 'mute', 'unmute', 'lock', 'unlock', 'antilink', 'welcome', 'goodbye', 'admins', 'members'],
  category: 'Group',
  description: 'Group management (admins)',
  async execute(ctx) {
    const { command, query, args, reply, sock, jid } = ctx;
    const group = await groupContext(ctx);
    if (!group) return;
    const { metadata, participants, senderAdmin, botAdmin } = group;

    if (command === 'groupinfo') {
      return reply(`👥 *${metadata.subject}*\nMembers: ${participants.length}\nAdmins: ${participants.filter((p) => p.admin).length}\n${metadata.desc || ''}`);
    }
    if (command === 'admins') {
      const admins = participants.filter((p) => p.admin);
      return sock.sendMessage(jid, { text: `👑 *Admins*\n${admins.map((p) => `@${p.id.split('@')[0]}`).join('\n')}`, mentions: admins.map((p) => p.id) });
    }
    if (command === 'members') return reply(`👥 This group has *${participants.length}* members.`);

    if (!senderAdmin) return reply('Admins only.');

    switch (command) {
      case 'tagall': {
        const mentions = participants.map((p) => p.id);
        return sock.sendMessage(jid, { text: `📢 ${query || 'Attention everyone!'}\n\n${mentions.map((id) => `@${id.split('@')[0]}`).join(' ')}`, mentions });
      }
      case 'hidetag': {
        const mentions = participants.map((p) => p.id);
        return sock.sendMessage(jid, { text: query || '📢', mentions });
      }
      case 'kick': case 'promote': case 'demote': case 'add': {
        if (!botAdmin) return reply('Make the bot an admin first.');
        const target = targetJid(ctx);
        if (!target) return reply(`Use: .${command} @user  or  .${command} 2547xxxxxxxx`);
        const action = { kick: 'remove', promote: 'promote', demote: 'demote', add: 'add' }[command];
        await sock.groupParticipantsUpdate(jid, [target], action);
        return reply(`✅ Done: ${command} @${target.split('@')[0]}`);
      }
      case 'link': case 'grouplink': {
        if (!botAdmin) return reply('Make the bot an admin first.');
        const code = await sock.groupInviteCode(jid);
        return reply(`🔗 https://chat.whatsapp.com/${code}`);
      }
      case 'revoke': {
        if (!botAdmin) return reply('Make the bot an admin first.');
        await sock.groupRevokeInvite(jid);
        return reply('✅ Group link reset.');
      }
      case 'setname': {
        if (!botAdmin || !query) return reply('Make bot admin, then use: .setname New Group Name');
        await sock.groupUpdateSubject(jid, query);
        return reply('✅ Group name updated.');
      }
      case 'setdesc': {
        if (!botAdmin || !query) return reply('Make bot admin, then use: .setdesc New description');
        await sock.groupUpdateDescription(jid, query);
        return reply('✅ Group description updated.');
      }
      case 'mute': await sock.groupSettingUpdate(jid, 'announcement'); return reply('🔇 Group muted. Only admins can send messages.');
      case 'unmute': await sock.groupSettingUpdate(jid, 'not_announcement'); return reply('🔊 Group unmuted.');
      case 'lock': await sock.groupSettingUpdate(jid, 'locked'); return reply('🔒 Group settings locked to admins.');
      case 'unlock': await sock.groupSettingUpdate(jid, 'unlocked'); return reply('🔓 Group settings unlocked.');
      case 'antilink': case 'welcome': case 'goodbye': {
        const value = (args[0] || '').toLowerCase();
        if (!['on', 'off'].includes(value)) return reply(`Use: .${command} on  or  .${command} off`);
        store.setGroup(jid, command, value === 'on');
        return reply(`✅ ${command} is now *${value}*.`);
      }
      default: return reply('Unknown group command. Try .menu');
    }
  },
};
