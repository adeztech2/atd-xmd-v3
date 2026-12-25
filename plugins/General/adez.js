import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
const exec = promisify(execFile);

const SLIDES = [
  ['ADEZ XMD', ['How to Deploy', 'by Arnold Adez', 'Adez Tech Nexus']],
  ['STEP 1', ['Get your SESSION ID', 'atd-pair.onrender.com', 'Enter number with country code']],
  ['STEP 2', ['Link WhatsApp', 'Settings > Linked Devices', '> Link with phone number', 'Enter the pairing code']],
  ['STEP 3', ['Copy SESSION_ID', 'Sent to your own WhatsApp', 'Never share it!']],
  ['RENDER', ['New > Web Service', 'Connect GitHub repo', 'Runtime: Docker']],
  ['ENV VARS', ['SESSION_ID = your session', 'DEVICE = default', 'BOTNAME = ADEZ XMD']],
  ['DEPLOY', ['Click Deploy', 'Wait for Connected Successfully', 'Keep-alive ping ok']],
  ['TEST', ['Send .menu on WhatsApp', 'Tap TAP HERE', 'Enjoy ADEZ XMD!']],
];
const SCRIPT = 'Welcome to ADEZ XMD, by Arnold Adez. Here is how to deploy your bot. Step one, get your session I D. Open atd-pair dot onrender dot com, and enter your WhatsApp number with country code. Step two, link WhatsApp. Go to Settings, Linked Devices, Link with phone number, and enter the pairing code. Step three, copy your session I D. It is sent to your own WhatsApp. Never share it. Now deploy on Render. Create a new Web Service, connect the GitHub repo, and choose Docker runtime. Add environment variables. SESSION I D equals your session. DEVICE equals default. BOTNAME equals ADEZ XMD. Click Deploy, and wait for Connected Successfully. Finally, test it. Send dot menu on WhatsApp, tap TAP HERE, and enjoy ADEZ XMD!';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

async function makeVideo() {
  const sharp = (await import('sharp')).default;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adez-'));
  try {
    for (let i = 0; i < SLIDES.length; i++) {
      const [title, lines] = SLIDES[i];
      const texts = lines.map((l, j) =>
        `<text x="640" y="${300 + j * 70}" font-family="DejaVu Sans" font-size="42" fill="white" text-anchor="middle">${esc(l)}</text>`).join('');
      const svg = `<svg width="1280" height="720"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#080a1c"/><stop offset="1" stop-color="#1e0a3c"/></linearGradient></defs><rect width="1280" height="720" fill="url(#g)"/><rect x="60" y="60" width="1160" height="600" rx="40" fill="none" stroke="#00e5ff" stroke-width="4"/><text x="640" y="170" font-family="DejaVu Sans" font-weight="bold" font-size="72" fill="#00e5ff" text-anchor="middle">${esc(title)}</text>${texts}<text x="640" y="640" font-family="DejaVu Sans" font-size="28" fill="#b478ff" text-anchor="middle">ADEZ XMD · Adez Tech Nexus</text></svg>`;
      await sharp(Buffer.from(svg)).png().toFile(path.join(dir, `slide${i}.png`));
    }
    // Free TTS in chunks
    const chunks = SCRIPT.match(/.{1,180}(?:\s|$)/g) || [SCRIPT];
    const parts = [];
    for (let i = 0; i < chunks.length; i++) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=${encodeURIComponent(chunks[i].trim())}`;
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`TTS failed ${res.status}`);
      const f = path.join(dir, `tts${i}.mp3`);
      fs.writeFileSync(f, Buffer.from(await res.arrayBuffer()));
      parts.push(f);
    }
    fs.writeFileSync(path.join(dir, 'audio.txt'), parts.map(f => `file '${f}'`).join('\n'));
    await exec('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'audio.txt'), '-c', 'copy', path.join(dir, 'narration.mp3')]);
    const { stdout } = await exec('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(dir, 'narration.mp3')]);
    const per = (parseFloat(stdout) / SLIDES.length).toFixed(2);
    let list = '';
    for (let i = 0; i < SLIDES.length; i++) list += `file '${path.join(dir, `slide${i}.png`)}'\nduration ${per}\n`;
    list += `file '${path.join(dir, `slide${SLIDES.length - 1}.png`)}'\n`;
    fs.writeFileSync(path.join(dir, 'list.txt'), list);
    const out = path.join(dir, 'adez.mp4');
    await exec('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
      '-i', path.join(dir, 'narration.mp3'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', '30',
      '-c:a', 'aac', '-shortest', out], { timeout: 180000 });
    return fs.readFileSync(out);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

export default {
  name: 'adez',
  aliases: ['deployvideo', 'tutorial'],
  description: 'Create ADEZ XMD deploy tutorial video',
  run: async (context) => {
    const { client, m } = context;
    await client.sendMessage(m.chat, { text: '🎬 Creating deploy tutorial video, wait...' }, { quoted: m });
    try {
      const video = await makeVideo();
      await client.sendMessage(m.chat, {
        video,
        caption: '🎬 *ADEZ XMD — How to Deploy*\nby Arnold Adez · Adez Tech Nexus\n\nPair site: https://atd-pair.onrender.com',
        mimetype: 'video/mp4'
      }, { quoted: m });
    } catch (e) {
      await client.sendMessage(m.chat, { text: `❌ Video failed: ${e.message}` }, { quoted: m });
    }
  }
};
