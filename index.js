const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  downloadMediaMessage,
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const config = require('./config');
const store = require('./lib/store');
const { loadPlugins, parseCommand } = require('./lib/plugins');
const { getInteractiveId } = require('./lib/interactive');
const { loadSessionFromEnv } = require('./lib/session');
const { startKeepAlive } = require('./lib/keepalive');

const plugins = loadPlugins();
console.log(`Loaded ${plugins.size} commands`);

function getText(message) {
  // A tapped button/list row sends its id, e.g. ".joke" or ".buttons ai".
  // Treat that id as the command text so buttons run real commands.
  return (
    getInteractiveId(message) ||
    message.conversation ||
    message.extendedTextMessage?.text ||
    message.imageMessage?.caption ||
    message.videoMessage?.caption ||
    ''
  );
}

function contextInfo(msg) {
  return msg.message?.extendedTextMessage?.contextInfo || {};
}

async function downloadMedia(sock, msg) {
  const quoted = contextInfo(msg).quotedMessage;
  const target = quoted
    ? {
        key: {
          remoteJid: msg.key.remoteJid,
          id: contextInfo(msg).stanzaId,
          participant: contextInfo(msg).participant,
        },
        message: quoted,
      }
    : msg;
  const type = Object.keys(target.message || {})[0];
  if (!['imageMessage', 'videoMessage', 'stickerMessage'].includes(type)) return null;
  return downloadMediaMessage(target, 'buffer', {}, {
    logger: pino({ level: 'silent' }),
    reuploadRequest: sock.updateMediaMessage,
  });
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      console.log('Scan this QR with WhatsApp > Linked devices > Link a device:');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'open') console.log(`${config.botName} is online ✅`);
    if (connection === 'close') {
      const status = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = status !== DisconnectReason.loggedOut;
      console.log('Connection closed. Reconnect:', shouldReconnect);
      if (shouldReconnect) startBot();
    }
  });

  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    try {
      const settings = store.group(id);
      if (action === 'add' && settings.welcome) {
        for (const user of participants) {
          await sock.sendMessage(id, {
            text: `👋 Welcome @${user.split('@')[0]}! Type .menu to see bot commands.`,
            mentions: [user],
          });
        }
      }
      if ((action === 'remove' || action === 'leave') && settings.goodbye) {
        for (const user of participants) {
          await sock.sendMessage(id, {
            text: `👋 Goodbye @${user.split('@')[0]}`,
            mentions: [user],
          });
        }
      }
    } catch (error) {
      console.error('Welcome/goodbye failed:', error.message);
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      if (!msg.message) continue;
      const jid = msg.key.remoteJid;
      const isGroup = jid.endsWith('@g.us');
      const sender = msg.key.participant || jid;
      const text = getText(msg.message);
      const botJid = sock.user?.id ? `${sock.user.id.split(':')[0]}@s.whatsapp.net` : '';
      const senderNumber = sender.split('@')[0];
      const isOwner = Boolean(msg.key.fromMe) || (config.ownerNumber && senderNumber === config.ownerNumber.replace(/\D/g, ''));

      // Anti-link: delete links from non-admins when enabled.
      if (isGroup && !msg.key.fromMe && store.group(jid).antilink && /https?:\/\/|chat\.whatsapp\.com/i.test(text)) {
        try {
          const metadata = await sock.groupMetadata(jid);
          const senderAdmin = metadata.participants.some(
            (p) => p.id === sender && (p.admin === 'admin' || p.admin === 'superadmin')
          );
          if (!senderAdmin) {
            await sock.sendMessage(jid, { delete: msg.key });
            await sock.sendMessage(jid, {
              text: `🚫 @${senderNumber} links are not allowed here.`,
              mentions: [sender],
            });
            continue;
          }
        } catch (error) {
          console.error('Anti-link failed:', error.message);
        }
      }

      const parsed = parseCommand(text, config.prefixes);
      if (!parsed) continue;
      const plugin = plugins.get(parsed.name);
      if (!plugin) continue;

      const reply = (content) => sock.sendMessage(jid, { text: String(content) }, { quoted: msg });
      const replyImage = (image, caption) =>
        sock.sendMessage(jid, { image: Buffer.isBuffer(image) ? image : { url: image }, caption }, { quoted: msg });
      const replyAudio = (audio) =>
        sock.sendMessage(jid, { audio: Buffer.isBuffer(audio) ? audio : { url: audio }, mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });

      try {
        await plugin.execute({
          sock,
          msg,
          jid,
          sender,
          botJid,
          isGroup,
          isOwner,
          command: parsed.name,
          args: parsed.args,
          query: parsed.query,
          mentioned: contextInfo(msg).mentionedJid || [],
          quotedParticipant: contextInfo(msg).participant || null,
          plugins,
          reply,
          replyImage,
          replyAudio,
          downloadMedia: () => downloadMedia(sock, msg),
        });
      } catch (error) {
        console.error(`Plugin ${parsed.name} failed:`, error);
        await reply('Sorry, that command failed. Check the example in .menu and try again.');
      }
    }
  });
}

// Keep-alive web server for Render/Heroku/Railway/etc: binds PORT,
// answers /health, and self-pings so free tiers stay awake longer.
startKeepAlive();

// Accept a long session ID (ADEZ~...) or a short one (ADEZ-XXXX)
// from the pair website, then start. Without SESSION_ID, the bot
// falls back to QR linking as before.
loadSessionFromEnv()
  .then((result) => {
    if (result.loaded) console.log(`Loaded ${result.kind} session ID (ADEZ) ✅`);
    return startBot();
  })
  .catch((error) => {
    console.error('Failed to start bot:', error);
    process.exit(1);
  });
