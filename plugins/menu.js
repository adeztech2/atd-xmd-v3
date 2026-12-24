const fs = require('fs');
const path = require('path');
const config = require('../config');

const MENU = `*GENERAL*
.menu .buttons .list .ping .alive .runtime .speed .info .owner .rules

*AI*
.ai <question> .imagine <prompt>

*DOWNLOAD / SEARCH*
.play <song> .video <name> .ytsearch <name>
.wiki <topic> .news .github <user> .npm <package>
.bible <verse> .crypto btc .forex USD KES 100 .ip 8.8.8.8

*MEDIA*
.sticker (reply to image) .toimg (reply to sticker)
.cat .dog .tts <text> .vv

*FUN*
.joke .quote .advice .fact .truth .dare .riddle
.compliment .8ball <question> .flip .dice
.love A + B .rate <thing> .choose tea or coffee

*TOOLS*
.calc 25*4 .weather Nairobi .define hello
.translate sw hello .qr <text/link> .shorten <link>
.time .date .password .uuid .encode .decode
.reverse .upper .lower .count .age 2000-01-15
.bmi 70 1.75 .percent 25 200

*GROUP (admins)*
.groupinfo .admins .members .tagall .hidetag
.kick @user .promote @user .demote @user .add 2547...
.link .revoke .setname .setdesc .mute .unmute
.lock .unlock .antilink on/off .welcome on/off .goodbye on/off

*OWNER*
.block .unblock .join <group link> .leave .restart`;

module.exports = {
  command: ['menu', 'help', 'commands'],
  category: 'General',
  description: 'Show all commands',
  menuText: MENU,
  async execute({ reply, replyImage }) {
    const caption = `🤖 *${config.botName} ${config.botVersion}*\nDev: ${config.ownerName}\nBrand: ${config.brand}\nContact: +${config.ownerNumber}\n\n${MENU}\n\nExample: .play Diamond Platnumz`;
    const imagePath = path.join(__dirname, '..', 'assets', 'menu.webp');
    const imageB64Path = `${imagePath}.b64`;
    if (replyImage && fs.existsSync(imagePath)) {
      return replyImage(fs.readFileSync(imagePath), caption);
    }
    // GitHub version ships the image as base64 text (menu.webp.b64)
    if (replyImage && fs.existsSync(imageB64Path)) {
      const image = Buffer.from(fs.readFileSync(imageB64Path, 'utf8').trim(), 'base64');
      return replyImage(image, caption);
    }
    return reply(caption);
  },
};
