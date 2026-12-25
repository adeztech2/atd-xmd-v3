// Menu: ONE message - bot picture on top, menu text as caption/body,
// "TAP HERE" button opening command categories (single_select list).
// Names-only style. If buttons fail, picture + full text menu is sent.
// Official @whiskeysockets/baileys native-flow only, no forks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../config.js';
import { settings } from './settings.js';

const assetsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');

export function botPicture() {
  const saved = settings.get('botPic');
  if (saved) return Buffer.from(saved, 'base64');
  const jpg = path.join(assetsDir, 'botpic.jpg');
  if (fs.existsSync(jpg)) return fs.readFileSync(jpg);
  const b64 = path.join(assetsDir, 'botpic.jpg.b64');
  if (fs.existsSync(b64)) return Buffer.from(fs.readFileSync(b64, 'utf8').trim(), 'base64');
  return null;
}

// Unique plugins grouped by category: { GENERAL: ['menu',...], ... }
export function categoriesOf(commands) {
  const groups = {};
  for (const plugin of new Set(commands?.values() || [])) {
    const cat = (plugin.category || 'General').toUpperCase();
    (groups[cat] ||= []).push(plugin.name);
  }
  for (const cat of Object.keys(groups)) groups[cat].sort();
  return groups;
}

const tableOf = (title, names) => [
  `╭────「 ${title} 」───`,
  '│◦➛╭───────────────',
  ...names.map((c, i) => `│◦➛ ${i + 1}. ${config.prefix}${c}`),
  '│◦➛╰─────────────',
  '╰──────────────',
].join('\n');

export function menuHeader(commands, userJid) {
  const total = new Set(commands?.values() || []).size;
  const user = String(userJid || '').split('@')[0].split(':')[0];
  return [
    user ? `👋 Hey, @${user}` : '👋 Hey',
    '',
    `╭───〔 *${config.botName}* 〕──────┈`,
    `│✷│▸ *TOTAL PLUGINS*: ${total}`,
    `│✷│▸ *PREFIX*: ${config.prefix}`,
    `│✷│▸ *DEV*: ${config.ownerName}`,
    '╰──────────────────┈⊷',
  ].join('\n');
}

export function fullMenuText(commands, userJid) {
  const groups = categoriesOf(commands);
  return [
    menuHeader(commands, userJid),
    '',
    ...Object.entries(groups).flatMap(([cat, names]) => [tableOf(cat, names), '']),
    `💬 Pair site: ${config.websiteUrl}`,
    'ᴡʜᴀᴛꜱᴀᴘᴘ ʙᴏᴛ ʙʏ ᴀᴅᴇᴢ xᴍᴅ',
  ].join('\n');
}

export async function sendMenu(sock, jid, msg, commands, args = []) {
  const groups = categoriesOf(commands);
  const cats = Object.keys(groups);
  const sender = msg?.key?.participant || msg?.key?.remoteJid || jid;
  const picture = botPicture();
  const wanted = String(args[0] || '').toUpperCase();

  // .menu <category> - names-only table for that category
  if (wanted && groups[wanted]) {
    const text = [menuHeader(commands, sender), '', tableOf(wanted, groups[wanted]), '',
      'ᴡʜᴀᴛꜱᴀᴘᴘ ʙᴏᴛ ʙʏ ᴀᴅᴇᴢ xᴍᴅ'].join('\n');
    if (picture) {
      try { return await sock.sendMessage(jid, { image: picture, caption: text }, { quoted: msg }); }
      catch { /* fall through to text */ }
    }
    return sock.sendMessage(jid, { text }, { quoted: msg });
  }

  const body = [
    menuHeader(commands, sender),
    '',
    'Tap *TAP HERE* to see command categories.',
    '',
    ...cats.map((c, i) => `${i + 1}. ${c} (${groups[c].length}) - ${config.prefix}menu ${c.toLowerCase()}`),
    '',
    `💬 Pair site: ${config.websiteUrl}`,
  ].join('\n');
  const rows = cats.map((c) => ({
    title: c[0] + c.slice(1).toLowerCase(),
    description: `${groups[c].length} commands`,
    id: `${config.prefix}menu ${c.toLowerCase()}`,
  }));

  // ONE message: picture header + caption body + TAP HERE button
  try {
    return await sock.sendMessage(jid, {
      interactive: {
        header: picture ? { image: picture } : { title: config.botName },
        body,
        footer: 'ᴡʜᴀᴛꜱᴀᴘᴘ ʙᴏᴛ ʙʏ ᴀᴅᴇᴢ xᴍᴅ',
        nativeFlow: {
          buttons: [{
            type: 'single_select',
            title: 'TAP HERE',
            sections: [{ title: 'Browse Categories', rows }],
          }],
        },
      },
    }, { quoted: msg });
  } catch (error) {
    console.error('Menu button failed, sending picture + full text:', error.message);
  }
  // Fallback: picture + full names-only text menu
  const text = fullMenuText(commands, sender);
  if (picture) {
    try { return await sock.sendMessage(jid, { image: picture, caption: text }, { quoted: msg }); }
    catch (error) { console.error('Menu picture failed:', error.message); }
  }
  return sock.sendMessage(jid, { text }, { quoted: msg });
}

// Numbered fallback kept for handler compatibility
export const MENU_OPTIONS = [
  { number: '1', id: '.ping', text: '🏓 Ping' },
  { number: '2', id: '.alive', text: '✅ Alive' },
  { number: '3', id: '.menu', text: '📋 Menu' },
  { number: '4', id: '.website', text: '🌐 Website' },
];
