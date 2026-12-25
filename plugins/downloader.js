// Download commands: send the ACTUAL media file, never a link/thumbnail.
// Engine: yt-dlp (free, open source) + ffmpeg (free) MP3 conversion.
// Backup method: second yt-dlp run with different format/extractor args.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const MAX_MB = Number(process.env.DOWNLOAD_MAX_MB) || 50;
const MAX_MINUTES = Number(process.env.DOWNLOAD_MAX_MINUTES) || 15;
const YTDLP = process.env.YTDLP_PATH || 'yt-dlp';

async function ytdlp(args, timeout = 180000) {
  return run(YTDLP, ['--no-playlist', '--no-warnings', ...args],
    { timeout, maxBuffer: 10 * 1024 * 1024 });
}

async function download(query, kind) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adez-dl-'));
  const target = /^https?:\/\//.test(query) ? query : `ytsearch1:${query}`;
  const clients = ['', 'android', 'ios', 'tv', 'web_safari'];
  const base = kind === 'audio'
    ? ['-x', '--audio-format', 'mp3', '--audio-quality', '5']
    : ['-f', 'bv*[height<=720]+ba/b[height<=720]/b', '--merge-output-format', 'mp4'];
  const attempts = clients.map((client) => [
    ...base,
    ...(client ? ['--extractor-args', `youtube:player_client=${client}`] : []),
  ]);
  let lastError;
  for (const attempt of attempts) {
    try {
      await ytdlp([
        '--retries', '3', '--fragment-retries', '3',
        ...(process.env.YT_COOKIES_FILE ? ['--cookies', process.env.YT_COOKIES_FILE] : []),
        ...attempt,
        '--max-filesize', `${MAX_MB}M`,
        '--match-filter', `duration <= ${MAX_MINUTES * 60}`,
        '-o', path.join(dir, 'media.%(ext)s'),
        target,
      ]);
      const file = fs.readdirSync(dir)
        .map((f) => path.join(dir, f))
        .find((f) => fs.statSync(f).size > 0);
      if (!file) throw new Error('download produced no file (too long, too big, or unavailable)');
      const size = fs.statSync(file).size;
      if (size > MAX_MB * 1024 * 1024) throw new Error(`file too big (limit ${MAX_MB}MB)`);
      return { dir, file, size };
    } catch (error) {
      lastError = error;
      for (const f of fs.readdirSync(dir)) fs.rmSync(path.join(dir, f), { force: true });
    }
  }
  fs.rmSync(dir, { recursive: true, force: true });
  const raw = String(lastError?.stderr || lastError?.stdout || lastError?.message || 'unknown error');
  const reason = /sign in|bot|cookies/i.test(raw)
    ? 'YouTube blocked this server IP (bot check). Set YT_COOKIES_FILE in Render env with exported YouTube cookies, or try again later'
    : raw.split('\n').filter(Boolean).at(-1)?.slice(0, 200);
  throw new Error(reason);
}

const command = (name, kind, usage) => ({
  name, category: 'Downloader', permission: 'user',
  description: usage,
  async execute({ sock, jid, msg, query, reply }) {
    if (!query) return reply(`❌ Usage: .${name} ${usage}`);
    await reply('⏳ Downloading...');
    let result;
    try {
      result = await download(query.trim(), kind);
      const buffer = fs.readFileSync(result.file);
      if (!buffer.length) throw new Error('downloaded file is empty');
      if (kind === 'audio') {
        await sock.sendMessage(jid, { audio: buffer, mimetype: 'audio/mpeg' }, { quoted: msg });
      } else {
        await sock.sendMessage(jid, { video: buffer, mimetype: 'video/mp4' }, { quoted: msg });
      }
    } catch (error) {
      await reply(`❌ Download failed: ${error.message}`);
    } finally {
      if (result?.dir) fs.rmSync(result.dir, { recursive: true, force: true });
    }
  },
});

export default [
  command('play', 'audio', '[song name or link]'),
  command('song', 'audio', '[song name or link]'),
  command('video', 'video', '[video name or link]'),
  command('tiktok', 'video', '[tiktok link]'),
  command('ig', 'video', '[instagram link]'),
  command('fb', 'video', '[facebook link]'),
];
