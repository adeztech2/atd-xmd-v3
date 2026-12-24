module.exports = {
  command: ['play', 'song', 'music'],
  category: 'Search',
  description: 'Find a song: .play <song name>',
  async execute({ query, reply }) {
    if (!query) return reply('Use: .play <song name>\nExample: .play Diamond Platnumz');
    const yts = require('yt-search');
    const result = await yts(query);
    const video = result.videos && result.videos[0];
    if (!video) return reply(`No song found for: ${query}`);
    await reply(
      `🎵 *${video.title}*\n` +
      `Duration: ${video.timestamp}\n` +
      `Views: ${video.views}\n` +
      `${video.url}`
    );
  },
};
