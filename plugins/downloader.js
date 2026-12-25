// Downloader commands. Libraries/APIs (all free):
//  .play/.video - yt-search (npm, free) YouTube search; sends link +
//                 thumbnail. No copyrighted audio/video download.
//  .tiktok/.ig/.fb - noembed.com oEmbed API (free, no key) for title/
//                 author/thumbnail; if DOWNLOADER_API_URL is set in
//                 .env, its direct media URL is downloaded instead,
//                 with size/length limits and temp-file cleanup.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const MAX_MB = Number(process.env.DOWNLOAD_MAX_MB) || 50;
const MAX_MINUTES = Number(process.env.DOWNLOAD_MAX_MINUTES) || 15;

async function ytSearch(query) {
  const { default: yts } = await import('yt-search');
  const result = await yts(query);
  return result.videos?.[0] || null;
}

async function sendDirectMedia(sock, jid, msg, url, kind) {
  const api = process.env.DOWNLOADER_API_URL;
  if (!api) return false;
  const res = await fetch(`${api.replace(/\/+$/, '')}?url=${encodeURIComponent(url)}`,
    { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`downloader API ${res.status}`);
  const data = await res.json();
  const mediaUrl = data.url || data.download || data.media;
  if (!mediaUrl) throw new Error('downloader API returned no media');
  if (data.duration && data.duration > MAX_MINUTES * 60) {
    throw new Error(`too long (limit ${MAX_MINUTES} minutes)`);
  }
  const media = await fetch(mediaUrl, { signal: AbortSignal.timeout(60000) });
  if (!media.ok) throw new Error(`media fetch ${media.status}`);
  const size = Number(media.headers.get('content-length') || 0);
  if (size > MAX_MB * 1024 * 1024) throw new Error(`file too big (limit ${MAX_MB}MB)`);
  const buffer = Buffer.from(await media.arrayBuffer());
  if (buffer.length > MAX_MB * 1024 * 1024) throw new Error(`file too big (limit ${MAX_MB}MB)`);
  const tmp = path.join(os.tmpdir(), `adez-${Date.now()}.${kind === 'audio' ? 'mp3' : 'mp4'}`);
  try {
    fs.writeFileSync(tmp, buffer);
    await sock.sendMessage(jid, kind === 'audio'
      ? { audio: fs.readFileSync(tmp), mimetype: 'audio/mpeg' }
      : { video: fs.readFileSync(tmp), mimetype: 'video/mp4' }, { quoted: msg });
  } finally {
    fs.rmSync(tmp, { force: true }); // delete temp file after sending
  }
  return true;
}

const ytCommand = (name, icon, kind) => ({
  name, category: 'Downloader', permission: 'user',
  description: `Search YouTube ${kind}`,
  async execute({ sock, jid, msg, query, reply }) {
    if (!query) return reply(`Usage: .${name} <song/video name or YouTube link>`);
    try {
      if (/youtube\.com|youtu\.be/.test(query)) {
        if (await sendDirectMedia(sock, jid, msg, query, kind)) return;
        return reply(`${icon} ${query}\n\nDirect download is off. Set DOWNLOADER_API_URL in .env to enable file downloads (limit ${MAX_MB}MB / ${MAX_MINUTES} min).`);
      }
      const video = await ytSearch(query);
      if (!video) return reply(`❌ No results for "${query}". Try another name.`);
      if (video.seconds > MAX_MINUTES * 60) {
        return reply(`❌ "${video.title}" is ${video.timestamp}, over the ${MAX_MINUTES} minute limit.\n${video.url}`);
      }
      const text = `${icon} *${video.title}*\n⏱️ ${video.timestamp} | 👁️ ${video.views?.toLocaleString() || '-'}\n🔗 ${video.url}`;
      if (video.thumbnail) {
        try { return await sock.sendMessage(jid, { image: { url: video.thumbnail }, caption: text }, { quoted: msg }); }
        catch { /* text fallback */ }
      }
      return reply(text);
    } catch (error) {
      return reply(`❌ Download/search failed: ${error.message}. Check the link and try again.`);
    }
  },
});

const socialCommand = (name, icon, hosts) => ({
  name, category: 'Downloader', permission: 'user',
  description: `Download/info from ${name} link`,
  async execute({ sock, jid, msg, query, reply }) {
    const url = (query || '').trim();
    if (!url || !hosts.some((h) => url.includes(h))) {
      return reply(`Usage: .${name} <${hosts[0]} link>`);
    }
    try {
      if (await sendDirectMedia(sock, jid, msg, url, 'video')) return;
      const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`,
        { signal: AbortSignal.timeout(20000) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) throw new Error(data.error || `oEmbed ${res.status}`);
      const text = `${icon} *${data.title || 'Video'}*\n👤 ${data.author_name || '-'}\n🔗 ${url}\n\nDirect download is off. Set DOWNLOADER_API_URL in .env to enable file downloads (limit ${MAX_MB}MB / ${MAX_MINUTES} min).`;
      if (data.thumbnail_url) {
        try { return await sock.sendMessage(jid, { image: { url: data.thumbnail_url }, caption: text }, { quoted: msg }); }
        catch { /* text fallback */ }
      }
      return reply(text);
    } catch (error) {
      return reply(`❌ Could not fetch that link: ${error.message}. It may be private, deleted, or region-locked.`);
    }
  },
});

export default [
  ytCommand('play', '🎵', 'audio'),
  ytCommand('video', '🎬', 'video'),
  socialCommand('tiktok', '🎵', ['tiktok.com']),
  socialCommand('ig', '📸', ['instagram.com']),
  socialCommand('fb', '📘', ['facebook.com', 'fb.watch']),
];
