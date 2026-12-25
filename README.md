# A.T.D XMD v3 (Baileys 7)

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
