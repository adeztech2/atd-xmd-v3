import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
const exec = promisify(execFile);

// .mix <search> — search mixes on hearthis.at
// .mix <hearthis.at link> — download mix as MP3
async function searchMixes(query) {
  const url = `https://www.bing.com/search?format=rss&q=${encodeURIComponent('site:hearthis.at ' + query + ' mix')}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) });
  const xml = await res.text();
  const items = [...xml.matchAll(/<item><title>(.*?)<\/title><link>(.*?)<\/link>/g)]
    .map(m => ({ title: m[1].replace(/&amp;/g, '&'), link: m[2].replace(/&amp;/g, '&') }))
    .filter(i => /hearthis\.at\/[^/]+\/[^/]+\/?$/.test(i.link));
  const seen = new Set();
  return items.filter(i => !seen.has(i.link) && seen.add(i.link)).slice(0, 10);
}

async function downloadMix(link) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mix-'));
  try {
    let bin = '/app/database/bin/yt-dlp';
    if (!fs.existsSync(bin)) {
      bin = path.join(os.tmpdir(), 'yt-dlp');
      if (!fs.existsSync(bin)) {
        const res = await fetch('https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux',
          { signal: AbortSignal.timeout(120000) });
        if (!res.ok) throw new Error('yt-dlp download failed');
        fs.writeFileSync(bin, Buffer.from(await res.arrayBuffer()), { mode: 0o755 });
      }
    }
    await exec(bin, ['--no-warnings', '--no-check-certificates', '--no-playlist', '-x', '--audio-format', 'mp3',
      '--max-filesize', '60M', '-o', path.join(dir, 'mix.%(ext)s'), '--', link],
      { timeout: 300000, maxBuffer: 16 * 1024 * 1024 });
    const file = fs.readdirSync(dir).map(f => path.join(dir, f))
      .find(f => /\.(mp3|m4a|opus)$/i.test(f));
    if (!file) throw new Error('downloaded file not found');
    return fs.readFileSync(file);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

export default {
  name: 'mix',
  aliases: ['hearthis', 'dj mix'.replace(' ', '')],
  description: 'Search/download mixes from hearthis.at',
  run: async (context) => {
    const { client, m, text, prefix } = context;
    if (!text) {
      return client.sendMessage(m.chat, {
        text: `🎧 *MIX — hearthis.at*\n\nSearch: ${prefix}mix afrobeats\nDownload: ${prefix}mix https://hearthis.at/artist/track/`
      }, { quoted: m });
    }
    const linkMatch = text.match(/https?:\/\/(?:www\.)?hearthis\.at\/[^\s]+/i);
    try {
      if (linkMatch) {
        await client.sendMessage(m.chat, { text: '⬇️ Downloading mix, wait...' }, { quoted: m });
        const audio = await downloadMix(linkMatch[0]);
        await client.sendMessage(m.chat, {
          audio, mimetype: 'audio/mpeg', fileName: 'ADEZ-XMD-mix.mp3'
        }, { quoted: m });
      } else {
        const results = await searchMixes(text);
        if (!results.length) throw new Error(`no mixes found for "${text}"`);
        const list = results.map((r, i) => `${i + 1}. *${r.title}*\n${r.link}`).join('\n\n');
        await client.sendMessage(m.chat, {
          text: `🎧 *Mixes for "${text}" — hearthis.at*\n\n${list}\n\nDownload: ${prefix}mix <link>`
        }, { quoted: m });
      }
    } catch (e) {
      await client.sendMessage(m.chat, { text: `❌ Mix failed: ${e.message}` }, { quoted: m });
    }
  }
};
