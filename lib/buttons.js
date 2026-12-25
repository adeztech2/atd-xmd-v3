// Interactive buttons using OFFICIAL @whiskeysockets/baileys 7.3.0
// native-flow messages (no forks, no button packages).
//
// Docs note (Baileys 7 Types/Interactive): WhatsApp Web shows either
// quick replies only OR call-to-action buttons only - mixing them in
// one message makes WhatsApp Web refuse it. So the menu sends:
//   1) quick-reply buttons (.ping / .alive / .menu)
//   2) a separate CTA URL button message (website/channel)
// Every button id is a typed command, and the body contains a
// numbered text fallback (reply 1-4 in DM, or type the command).
import { config } from '../config.js';

export const MENU_OPTIONS = [
  { number: '1', id: '.ping', text: '🏓 Ping' },
  { number: '2', id: '.alive', text: '✅ Alive' },
  { number: '3', id: '.menu', text: '📋 Menu' },
  { number: '4', id: '.website', text: '🌐 Website' },
];

export function numberedMenuText() {
  return [
    `🤖 *${config.botName}*`,
    `Dev: ${config.ownerName} | ${config.brand}`,
    '',
    ...MENU_OPTIONS.map((o) => `${o.number}. ${o.text}  (${o.id})`),
    '',
    'Tap a button, reply with a number (DM), or type the command.',
    'Group admins: .tagall .kick .promote .demote',
  ].join('\n');
}

export async function sendMenu(sock, jid, quoted) {
  const body = numberedMenuText();
  try {
    await sock.sendMessage(jid, {
      interactive: {
        body,
        footer: config.brand,
        nativeFlow: {
          buttons: MENU_OPTIONS.slice(0, 3).map((o) => ({
            type: 'quick_reply', id: o.id, text: o.text,
          })),
        },
      },
    }, { quoted });
  } catch (error) {
    // Fallback: numbered text menu always works.
    console.error('Button menu failed, sending text menu:', error.message);
    await sock.sendMessage(jid, { text: body }, { quoted });
    return;
  }
  // Separate CTA message for the URL button (see docs note above).
  if (config.websiteUrl) {
    try {
      await sock.sendMessage(jid, {
        interactive: {
          body: `🌐 ${config.brand}`,
          footer: config.botName,
          nativeFlow: {
            buttons: [{ type: 'cta_url', text: '🌐 Website / Channel', url: config.websiteUrl }],
          },
        },
      });
    } catch (error) {
      console.error('URL button failed:', error.message);
      await sock.sendMessage(jid, { text: `🌐 ${config.websiteUrl}` });
    }
  }
}
