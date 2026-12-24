module.exports = {
  command: ['vv', 'viewonce'],
  category: 'Media',
  description: 'View-once info',
  async execute({ reply }) {
    // View-once media is sent to be seen once. This starter does not
    // extract or re-send other people's view-once photos/videos.
    await reply(
      'View-once photos/videos are meant to be opened once in WhatsApp. ' +
      'Ask the sender to send it normally if you need to keep it.'
    );
  },
};
