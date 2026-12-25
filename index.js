// ADEZ XMD - Baileys 7 (ESM, Node >= 20)
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import { config } from './config.js';
import { loadSession } from './lib/session.js';
import { loadPlugins, createHandler } from './lib/handler.js';
import { startKeepAlive, setConnected } from './lib/keepalive.js';
import { settings, initSettings } from './lib/settings.js';
import { botPicture } from './lib/buttons.js';

await initSettings();
const commands = await loadPlugins();
console.log(`Loaded ${commands.size} commands/aliases`);

startKeepAlive();

// Seed credentials from SESSION_ID (from the pair site) on first boot.
const seeded = loadSession(config.sessionId, config.authDir);
if (seeded.loaded) console.log('Loaded SESSION_ID ✅');
else if (seeded.reason === 'no-session-id') {
  console.log('No SESSION_ID set - pair first with the pair site, or scan QR below.');
}

let reconnectDelay = 2000;
let badSessionCount = 0;
let connectedAlertSent = false;
let lastDrop = null;
let lastNotice = 0;

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(config.authDir);
  const { version } = await fetchLatestBaileysVersion().catch(() => ({ version: undefined }));

  console.log(`Auth: registered=${Boolean(state.creds.registered)} me=${Boolean(state.creds.me?.id)} platform=${state.creds.platform || 'unknown'}`);
  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    markOnlineOnConnect: false,
  });

  // Direct pairing fallback: set PAIR_NUMBER (no SESSION_ID) and the
  // pairing code is printed in logs. Enter it in WhatsApp quickly.
  if (config.pairNumber && !state.creds.registered) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(config.pairNumber);
        console.log(`PAIRING CODE for ${config.pairNumber}: ${code}`);
        console.log('WhatsApp > Linked devices > Link with phone number instead > enter code');
      } catch (e) { console.error('Pairing code failed:', e.message); }
    }, 3000);
  }

  // Save credential updates whenever WhatsApp rotates them.
  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) console.log('QR received - use the pair site instead, or scan via a QR viewer.');
    if (connection) setConnected(connection === 'open');
    if (connection === 'open') {
      reconnectDelay = 2000;
      badSessionCount = 0;
      console.log(`${config.botName} is online ✅`);
      const self = `${(sock.user?.id || config.ownerNumber).split(':')[0].split('@')[0]}@s.whatsapp.net`;
      if (!connectedAlertSent) {
        connectedAlertSent = true;
        setTimeout(async () => {
          const text = `✅ *${config.botName} CONNECTED*\nPrefix: ${config.prefix} | Dev: ${config.ownerName}`;
          try {
            await sock.sendMessage(self, {
              interactive: {
                header: botPicture() ? { image: botPicture() } : undefined,
                body: text, footer: config.brand,
                nativeFlow: { buttons: [
                  { type: 'single_select', text: 'Tap Here!', sections: [{ title: 'Quick Actions', rows: [
                    { title: 'Menu', description: 'Browse all commands', id: `${config.prefix}menu` },
                    { title: 'Ping', description: 'Check speed', id: `${config.prefix}ping` },
                    { title: 'Alive', description: 'Check the bot is online', id: `${config.prefix}alive` },
                    { title: 'Website', description: 'Pair website', id: `${config.prefix}website` },
                  ] }] },
                ] },
              },
            });
          } catch {
            await sock.sendMessage(self, { text: `${text}\n\n${config.prefix}menu  ${config.prefix}ping  ${config.prefix}alive` });
          }
          console.log('Connected alert sent ✅');
        }, 5000);
      } else if (lastDrop && Date.now() - lastNotice > 120000) {
        lastNotice = Date.now();
        const when = new Date(lastDrop.at).toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi' });
        sock.sendMessage(self, { text: `⚠️ *BOT DISCONNECTED*\nConnection lost at ${when} (code ${lastDrop.code}).\nReconnected ✅` })
          .catch((e) => console.error('Disconnect notice failed:', e.message));
        lastDrop = null;
      }
    }
    if (connection === 'close') {
      const status = lastDisconnect?.error?.output?.statusCode;
      const conflict = /conflict/i.test(lastDisconnect?.error?.message || '');
      lastDrop = lastDrop || { code: status ?? 'unknown', at: Date.now() };
      if (status === DisconnectReason.loggedOut && !conflict) {
        console.log('Logged out. Get a fresh SESSION_ID from the pair site and redeploy.');
        return; // do NOT reconnect after logout
      }
      if (status === 400) {
        badSessionCount += 1;
        if (badSessionCount >= 5) {
          console.log('Connection closed (400) repeatedly: SESSION_ID is invalid, incomplete, or expired.');
          console.log('Get a fresh SESSION_ID from the pair site, update the SESSION_ID env var (exact copy, no spaces), then redeploy.');
          return; // stop reconnect loop on bad session
        }
      }
      // 440/conflict = another copy using this session: wait longer.
      const wait = status === 440 || conflict ? 30000 : reconnectDelay;
      console.log(`Connection closed (${status}). Reconnecting in ${wait / 1000}s...`);
      setTimeout(() => startBot().catch((e) => console.error('Reconnect failed:', e.message)), wait);
      reconnectDelay = Math.min(reconnectDelay * 2, 60_000); // backoff, max 60s
    }
  });

  const handleMessage = createHandler(sock, commands);
  sock.ev.on('call', async (calls) => {
    if (!settings.get('anticall', false)) return;
    for (const call of calls) {
      if (call.status === 'offer') {
        await sock.rejectCall(call.id, call.from).catch(() => {});
        await sock.sendMessage(call.from, { text: '🚫 Calls are not accepted (anti-call).' }).catch(() => {});
      }
    }
  });
  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    try {
      if (action === 'add' && settings.chatOn('welcome', id)) {
        for (const p of participants) {
          await sock.sendMessage(id, { text: `👋 Welcome @${p.split('@')[0]}!`, mentions: [p] });
        }
      }
      if ((action === 'remove' || action === 'leave') && settings.chatOn('goodbye', id)) {
        for (const p of participants) {
          await sock.sendMessage(id, { text: `👋 Goodbye @${p.split('@')[0]}`, mentions: [p] });
        }
      }
    } catch (e) { console.error('Welcome/goodbye failed:', e.message); }
  });
  const onlineTimer = setInterval(() => {
    if (settings.get('alwaysonline', false)) sock.sendPresenceUpdate('available').catch(() => {});
  }, 60000);
  onlineTimer.unref?.();

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    // Auto status: view + optional react (off by default, owner toggles)
    for (const msg of messages) {
      if (msg.key.remoteJid !== 'status@broadcast' || msg.key.fromMe) continue;
      try {
        if (settings.get('autoview', false)) await sock.readMessages([msg.key]);
        if (settings.get('autoreact', false)) {
          await sock.sendMessage('status@broadcast',
            { react: { text: process.env.AUTOREACT_EMOJI || '❤️', key: msg.key } },
            { statusJidList: [msg.key.participant] });
        }
      } catch (e) { console.error('Auto status failed:', e.message); }
    }
    for (const msg of messages) {
      const recent = Date.now() / 1000 - Number(msg.messageTimestamp) < 60;
      if (type !== 'notify' && !(msg.key.fromMe && recent)) continue;
      await handleMessage(msg);
    }
  });

  return sock;
}

startBot().catch((error) => {
  console.error('Failed to start bot:', error.message);
  process.exit(1);
});
