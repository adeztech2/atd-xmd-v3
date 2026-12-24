module.exports = {
  command: ['video', 'ytv', 'youtube'],
  category: 'Search',
  description: 'Find a video: .video <name>',
  async execute({ query, reply }) {
    if (!query) return reply('Use: .video <video name>\nExample: .video funny cats');
    const yts = require('yt-search');
    const result = await yts(query);
    const video = result.videos && result.videos[0];
    if (!video) return reply(`No video found for: ${query}`);
    await reply(
      `🎬 *${video.title}*\n` +
      `Duration: ${video.timestamp}\n` +
      `Views: ${video.views}\n` +
      `${video.url}`
    );
  },
};
