// A.T.D XMD v3 - Baileys 7 (ESM, Node >= 20)
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import { config } from './config.js';
import { loadSession } from './lib/session.js';
import { loadPlugins, createHandler } from './lib/handler.js';
import { startKeepAlive } from './lib/keepalive.js';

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

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(config.authDir);
  const { version } = await fetchLatestBaileysVersion().catch(() => ({ version: undefined }));

  console.log(`Auth: registered=${Boolean(state.creds.registered)} me=${Boolean(state.creds.me?.id)} platform=${state.creds.platform || 'unknown'}`);
  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: [config.botName, 'Chrome', '1.0.0'],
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
    if (connection === 'open') {
      reconnectDelay = 2000;
      badSessionCount = 0;
      console.log(`${config.botName} is online ✅`);
      if (!connectedAlertSent) {
        connectedAlertSent = true;
        const alertJid = sock.user?.id || `${config.ownerNumber}@s.whatsapp.net`; // alert the linked number itself
        sock.sendMessage(alertJid, {
          text: `✅ *${config.botName} connected*\n\n🤖 Bot is online and ready.\nSend *.menu* to see commands.\n\n👨‍💻 Dev: Arnold Adez\n🏢 Adez Tech Nexus`,
        }).then(() => console.log('Connected alert sent ✅'))
          .catch((e) => console.error('Connected alert failed:', e.message));
      }
    }
    if (connection === 'close') {
      const status = lastDisconnect?.error?.output?.statusCode;
      if (status === DisconnectReason.loggedOut) {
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
      console.log(`Connection closed (${status}). Reconnecting in ${reconnectDelay / 1000}s...`);
      setTimeout(() => startBot().catch((e) => console.error('Reconnect failed:', e.message)),
        reconnectDelay);
      reconnectDelay = Math.min(reconnectDelay * 2, 60_000); // backoff, max 60s
    }
  });

  const handleMessage = createHandler(sock, commands);
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) await handleMessage(msg);
  });

  return sock;
}

startBot().catch((error) => {
  console.error('Failed to start bot:', error.message);
  process.exit(1);
});
