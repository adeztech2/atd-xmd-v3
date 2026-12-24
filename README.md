# A.T.D XMD v3

A WhatsApp bot with many plugin commands, built for Arnold.
125 commands/aliases are loaded by the plugin system.

## Commands

**General**
`.menu` `.buttons` `.list` `.ping` `.alive` `.runtime` `.speed` `.info` `.owner` `.rules`

**AI**
`.ai <question>` `.imagine <prompt>`

**Search**
`.play <song>` `.video <name>` `.ytsearch <name>` `.wiki <topic>`
`.news` `.github <user>` `.npm <package>` `.bible John 3:16`
`.crypto btc` `.forex USD KES 100` `.ip 8.8.8.8`

**Media**
`.sticker` (reply to an image) `.toimg` (reply to a sticker)
`.cat` `.dog` `.tts <text>` `.vv`

**Fun**
`.joke` `.quote` `.advice` `.fact` `.truth` `.dare` `.riddle`
`.compliment` `.8ball <question>` `.flip` `.dice`
`.love A + B` `.rate <thing>` `.choose tea or coffee`

**Tools**
`.calc 25*4` `.weather Nairobi` `.define hello`
`.translate sw hello` `.qr <text/link>` `.shorten <link>`
`.time` `.date` `.password` `.uuid` `.encode` `.decode`
`.reverse` `.upper` `.lower` `.count` `.age 2000-01-15`
`.bmi 70 1.75` `.percent 25 200`

**Group (admins, bot must be admin for most)**
`.groupinfo` `.admins` `.members` `.tagall` `.hidetag`
`.kick @user` `.promote @user` `.demote @user` `.add 2547...`
`.link` `.revoke` `.setname` `.setdesc` `.mute` `.unmute`
`.lock` `.unlock` `.antilink on/off` `.welcome on/off` `.goodbye on/off`

**Owner**
`.block` `.unblock` `.join <group link>` `.leave` `.restart`

You can also use `!menu` or `/menu`.

## Run it

You need Node.js 18 or newer.

```bash
cd atd-xmd-v3
npm install
npm start
```

Then scan the QR code:
WhatsApp > Settings > Linked devices > Link a device

Keep the terminal / server running. If you close it, the bot goes offline.
For 24/7 use, host it on a VPS or a Node hosting service that stays on.
Set your number in `config.js` (`ownerNumber`) so owner commands know you.

## Test it

```bash
npm test        # offline tests for the commands
npm run live-test   # calls the real free APIs (weather, AI, play, etc.)
```

Both test suites passed when this version was built.

## Add a new plugin

Create a new file in `plugins/`, for example `plugins/hello.js`:

```js
module.exports = {
  command: ['hello'],
  category: 'Fun',
  description: 'Say hello',
  async execute({ reply }) {
    await reply('Hello from ADEZ!');
  },
};
```

Restart the bot. Now `.hello` works.

## Important

- Use a spare WhatsApp number for testing first. Unofficial WhatsApp bots can be restricted or banned by WhatsApp.
- Do not spam people or groups.
- `.play` and `.video` return YouTube links. They do not download copyrighted audio/video.
- `.vv` does not extract other people's view-once media.
- Some commands use free public APIs (weather, AI image, jokes, etc.). If one API is down, that one command may fail while the rest keep working.
- Never share the `auth_info` folder. It contains your WhatsApp login session.

## Pair website & session IDs

The `pair-site/` folder is a website where users pair their WhatsApp
number and get a session ID with the **ADEZ** prefix.

Run it:

```bash
cd pair-site
npm install
SESSION_SECRET=choose-a-long-secret npm start
```

Then open the site, enter a WhatsApp number with country code, and
enter the pair code in WhatsApp > Linked devices > Link with phone
number instead.

After pairing, the site gives two session IDs:

- **Long:** `ADEZ~<base64>` — works anywhere, no server needed.
- **Short:** `ADEZ-XXXXXXXXXXXX` — stored on the pair website.

The bot accepts both. Set environment variables where the bot runs:

```bash
# Long session ID
SESSION_ID=ADEZ~....

# OR short session ID
SESSION_ID=ADEZ-XXXXXXXXXXXX
SESSION_SERVER_URL=https://your-pair-website.example.com
SESSION_SECRET=choose-a-long-secret
```

> ⚠️ A session ID is a full WhatsApp login. Never share it, never
> commit it to GitHub, and only use it in your own deployment.
> `auth_info/`, `pair-site/sessions/` and `.env` are gitignored.
