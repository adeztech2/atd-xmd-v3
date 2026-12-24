const { fetchJson } = require('../lib/http');

module.exports = {
  command: ['cat', 'dog', 'imagine', 'image', 'aiimage', 'tts', 'say', 'sticker', 's', 'toimg', 'toimage'],
  category: 'Media',
  description: 'Images, stickers and voice',
  async execute(ctx) {
    const { command, query, reply, replyImage, replyAudio, downloadMedia, sock, jid, msg } = ctx;
    switch (command) {
      case 'cat': {
        const data = await fetchJson('https://api.thecatapi.com/v1/images/search');
        return replyImage(data[0].url, '🐱 Meow!');
      }
      case 'dog': {
        const data = await fetchJson('https://dog.ceo/api/breeds/image/random');
        return replyImage(data.message, '🐶 Woof!');
      }
      case 'imagine': case 'image': case 'aiimage': {
        if (!query) return reply('Use: .imagine a lion in Nairobi at sunset');
        const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(query)}?width=1024&height=1024&nologo=true`;
        return replyImage(url, `🎨 ${query}`);
      }
      case 'tts': case 'say': {
        if (!query) return reply('Use: .tts Hello Arnold');
        const text = query.slice(0, 200);
        return replyAudio(`https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=en&client=tw-ob`);
      }
      case 'sticker': case 's': {
        const media = await downloadMedia();
        if (!media) return reply('Send/reply to an image with .sticker');
        const sharp = require('sharp');
        const sticker = await sharp(media)
          .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .webp()
          .toBuffer();
        return sock.sendMessage(jid, { sticker }, { quoted: msg });
      }
      case 'toimg': case 'toimage': {
        const media = await downloadMedia();
        if (!media) return reply('Reply to a sticker with .toimg');
        const sharp = require('sharp');
        const image = await sharp(media).png().toBuffer();
        return sock.sendMessage(jid, { image, caption: '🖼️ Here is your image' }, { quoted: msg });
      }
      default: return reply('Unknown media command. Try .menu');
    }
  },
};
