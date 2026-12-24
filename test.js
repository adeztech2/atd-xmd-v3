const assert = require('assert');
const config = require('./config');
const { loadPlugins, parseCommand } = require('./lib/plugins');

const plugins = loadPlugins();

function mockSock() {
  const calls = [];
  return {
    calls,
    async sendMessage(jid, content) { calls.push(['sendMessage', jid, content]); return {}; },
    async groupMetadata() {
      return {
        subject: 'Test Group', desc: 'A test group',
        participants: [
          { id: '254700000001@s.whatsapp.net', admin: 'admin' },
          { id: '254700000002@s.whatsapp.net', admin: null },
          { id: '254700000009@s.whatsapp.net', admin: 'admin' },
        ],
      };
    },
    async groupParticipantsUpdate(...a) { calls.push(['participants', ...a]); },
    async groupInviteCode() { return 'TESTCODE123'; },
    async groupRevokeInvite(...a) { calls.push(['revoke', ...a]); },
    async groupUpdateSubject(...a) { calls.push(['subject', ...a]); },
    async groupUpdateDescription(...a) { calls.push(['desc', ...a]); },
    async groupSettingUpdate(...a) { calls.push(['setting', ...a]); },
    async updateBlockStatus(...a) { calls.push(['block', ...a]); },
    async groupAcceptInvite(...a) { calls.push(['join', ...a]); },
    async groupLeave(...a) { calls.push(['leave', ...a]); },
  };
}

async function runCommand(text, overrides = {}) {
  const parsed = parseCommand(text, config.prefixes);
  assert(parsed, `could not parse ${text}`);
  const plugin = plugins.get(parsed.name);
  assert(plugin, `missing plugin for ${text}`);
  const out = { texts: [], images: [], audios: [] };
  const sock = overrides.sock || mockSock();
  const ctx = {
    sock,
    msg: { key: { remoteJid: '123@g.us' } },
    jid: '123@g.us',
    sender: '254700000001@s.whatsapp.net',
    botJid: '254700000009@s.whatsapp.net',
    isGroup: true,
    isOwner: true,
    command: parsed.name,
    args: parsed.args,
    query: parsed.query,
    mentioned: ['254700000002@s.whatsapp.net'],
    quotedParticipant: null,
    plugins,
    reply: async (t) => { out.texts.push(String(t)); },
    replyImage: async (image, caption) => { out.images.push([image, caption]); },
    replyAudio: async (audio) => { out.audios.push(audio); },
    downloadMedia: async () => overrides.media || null,
    ...overrides.ctx,
  };
  await plugin.execute(ctx);
  out.sock = sock;
  return out;
}

async function run() {
  console.log(`Commands loaded: ${plugins.size}`);
  assert(plugins.size >= 120, `expected 120+ commands/aliases, got ${plugins.size}`);

  const offline = [
    '.menu', '.buttons', '.buttons ai', '.buttons fun', '.buttons tools', '.list', '.ping', '.alive', '.runtime', '.speed', '.info', '.rules', '.owner', '.vv',
    '.truth', '.dare', '.riddle', '.compliment', '.8ball Will I win?', '.flip', '.dice',
    '.love Arnold + Mary', '.rate pizza', '.choose tea or coffee',
    '.calc 25*4+10', '.time', '.date', '.password 16', '.uuid', '.encode hello',
    '.decode aGVsbG8=', '.reverse hello', '.upper hello', '.lower HELLO',
    '.count hello world', '.age 2000-01-15', '.bmi 70 1.75', '.percent 25 200',
    '.qr https://example.com', '.tts Hello Arnold', '.imagine a lion in Nairobi',
    '.groupinfo', '.admins', '.members', '.tagall Hello', '.hidetag Hello',
    '.kick @user', '.promote @user', '.demote @user', '.add 254712345678',
    '.link', '.revoke', '.setname New Name', '.setdesc New description',
    '.mute', '.unmute', '.lock', '.unlock',
    '.antilink on', '.antilink off', '.welcome on', '.goodbye on',
    '.block 254712345678', '.unblock 254712345678',
    '.join https://chat.whatsapp.com/TESTCODE', '.leave',
    '.play', '.video', '.ai', '.weather', // weather with default city is live; handled below if network fails
  ];

  for (const command of offline) {
    if (command === '.weather') continue; // live test covers it
    const out = await runCommand(command);
    const produced = out.texts.length + out.images.length + out.audios.length + out.sock.calls.length;
    assert(produced > 0, `${command} produced no output`);
    console.log(`✅ ${command} -> ${(out.texts[0] || out.images[0]?.[1] || 'media/action').slice(0, 70).replace(/\n/g, ' ')}`);
  }

  // Sticker + toimg with a real generated image
  const sharp = require('sharp');
  const png = await sharp({ create: { width: 100, height: 100, channels: 4, background: { r: 255, g: 0, b: 0, alpha: 1 } } }).png().toBuffer();
  const stickerOut = await runCommand('.sticker', { media: png });
  assert(stickerOut.sock.calls[0][2].sticker.length > 0, 'sticker buffer empty');
  console.log('✅ .sticker -> real WebP sticker buffer');

  const webp = await sharp(png).webp().toBuffer();
  const imgOut = await runCommand('.toimg', { media: webp });
  assert(imgOut.sock.calls[0][2].image.length > 0, 'image buffer empty');
  console.log('✅ .toimg -> real PNG image buffer');

  // Buttons: structure + tapped-button parsing
  const btn = await runCommand('.buttons');
  const btnContent = btn.sock.calls[0][2];
  assert.strictEqual(btnContent.buttons.length, 3, 'main menu should have 3 buttons');
  assert.strictEqual(btnContent.buttons[0].buttonId, '.buttons ai');
  const list = await runCommand('.list');
  assert.strictEqual(list.sock.calls[0][2].sections.length, 3, 'list should have 3 sections');
  const { getInteractiveId } = require('./lib/interactive');
  assert.strictEqual(getInteractiveId({ buttonsResponseMessage: { selectedButtonId: '.joke' } }), '.joke');
  assert.strictEqual(getInteractiveId({ listResponseMessage: { singleSelectReply: { selectedRowId: '.news' } } }), '.news');
  console.log('✅ buttons/list structure and tap parsing');

  // Calc correctness
  const calc = await runCommand('.calc 25*4+10');
  assert(calc.texts[0].includes('110'));
  // Session IDs: long (ADEZ~...) and short (ADEZ-XXXX)
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const session = require('./lib/session');
  const fakeCreds = { noiseKey: { private: 'a', public: 'b' }, signedIdentityKey: { private: 'c', public: 'd' }, registrationId: 123 };
  const longId = session.encodeLongSession(fakeCreds);
  assert(longId.startsWith('ADEZ~'), 'long session must start with ADEZ~');
  assert.deepStrictEqual(session.decodeLongSession(longId), fakeCreds);
  const shortId = session.makeShortId();
  assert(session.isShortSession(shortId), `short session format: ${shortId}`);
  const tmpAuth = fs.mkdtempSync(path.join(os.tmpdir(), 'atd-auth-'));
  const loaded = await session.loadSessionFromEnv({ sessionId: longId, authDir: tmpAuth });
  assert(loaded.loaded && loaded.kind === 'long');
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(tmpAuth, 'creds.json'), 'utf8')), fakeCreds);
  console.log(`✅ session IDs: long ${longId.slice(0, 12)}... and short ${shortId}`);

  // Keep-alive server: /health responds with bot status
  process.env.PORT = '0';
  const { startKeepAlive } = require('./lib/keepalive');
  const server = startKeepAlive();
  await new Promise((resolve) => server.on('listening', resolve));
  const health = await (await fetch(`http://127.0.0.1:${server.address().port}/health`)).json();
  assert(health.ok && health.bot.includes('A.T.D XMD'), 'keep-alive /health');
  await new Promise((resolve) => server.close(resolve));
  console.log('✅ keep-alive server /health');

  console.log('\nAll offline tests passed ✅');
}

run().catch((error) => { console.error(error); process.exit(1); });
