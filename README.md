# ADEZ XMD (Baileys 7)

WhatsApp bot - Node.js >= 20, Baileys 7.3.0 (ESM).
Dev: Arnold Adez | Brand: Adez Tech Nexus | Prefix: `.`

Commands: `.menu` `.ping` `.alive` `.tagall` `.kick` `.promote` `.demote`
Add commands by dropping a file in `plugins/` (see any existing plugin).

## Run
1. Get SESSION_ID from the pair site (sent to your own WhatsApp).
2. Copy `.env.example` to `.env`, paste SESSION_ID.
3. `npm install && npm start`

Deploy: Render (render.yaml), Heroku (Procfile), Docker (Dockerfile).
Keep-alive: GET /health + self-ping (KEEP_ALIVE_URL).

## Deploy on Heroku
[![Deploy](https://www.herokucdn.com/deploy/button.svg)](https://heroku.com/deploy?template=https://github.com/adeztech2/atd-xmd-v3)

1. Get SESSION_ID from https://atd-pair.onrender.com
2. Click Deploy button, fill SESSION_ID, deploy.
3. Or CLI: `heroku create`, `heroku config:set SESSION_ID=...`, `git push heroku main`, `heroku ps:scale web=1`.
Downloads work on Heroku: yt-dlp auto-downloads, ffmpeg comes from ffmpeg-static.
