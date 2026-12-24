// Live tests: these call the real free APIs the commands use.
// Run with: npm run live-test
const assert = require('assert');
const config = require('./config');
const { loadPlugins, parseCommand } = require('./lib/plugins');
const plugins = loadPlugins();

async function runCommand(text) {
  const parsed = parseCommand(text, config.prefixes);
  const plugin = plugins.get(parsed.name);
  const out = { texts: [], images: [], audios: [] };
  await plugin.execute({
    sock: { sendMessage: async () => ({}) },
    msg: {}, jid: '123@s.whatsapp.net', sender: '1@s.whatsapp.net', botJid: '9@s.whatsapp.net',
    isGroup: false, isOwner: true, command: parsed.name, args: parsed.args, query: parsed.query,
    mentioned: [], quotedParticipant: null, plugins,
    reply: async (t) => out.texts.push(String(t)),
    replyImage: async (image, caption) => out.images.push([image, caption]),
    replyAudio: async (audio) => out.audios.push(audio),
    downloadMedia: async () => null,
  });
  return out;
}

async function checkUrl(url, label) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  assert(response.ok, `${label} URL failed: ${response.status}`);
  console.log(`✅ ${label} URL works (${response.headers.get('content-type')})`);
}

async function run() {
  const commands = [
    '.joke', '.quote', '.advice', '.fact', '.weather Nairobi', '.define hello',
    '.translate sw hello friend', '.shorten https://example.com', '.wiki Kenya',
    '.github octocat', '.npm baileys', '.news', '.bible John 3:16', '.crypto btc',
    '.forex USD KES 100', '.ip 8.8.8.8', '.play Diamond Platnumz',
    '.video funny cats', '.ytsearch Diamond Platnumz', '.cat', '.dog',
    '.ai Reply with only the word OK',
  ];
  for (const command of commands) {
    const out = await runCommand(command);
    const produced = out.texts.length + out.images.length;
    assert(produced > 0, `${command} produced nothing`);
    const preview = (out.texts[0] || out.images[0][0]).slice(0, 90).replace(/\n/g, ' ');
    assert(!/failed|not found/i.test(preview), `${command} looks failed: ${preview}`);
    console.log(`✅ ${command} -> ${preview}`);
  }

  const qr = await runCommand('.qr https://example.com');
  await checkUrl(qr.images[0][0], '.qr');
  const tts = await runCommand('.tts Hello Arnold');
  await checkUrl(tts.audios[0], '.tts');
  const imagine = await runCommand('.imagine a lion in Nairobi');
  await checkUrl(imagine.images[0][0], '.imagine');

  console.log('\nAll live tests passed ✅');
}

run().catch((error) => { console.error(error); process.exit(1); });
