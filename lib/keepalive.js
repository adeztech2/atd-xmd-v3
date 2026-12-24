// Keep-alive web server for cloud hosts (Render, Heroku, Railway,
// Koyeb, Fly.io, VPS, Docker...).
//
// Many hosts expect a "web" process that listens on process.env.PORT,
// and free tiers sleep when they get no HTTP traffic. This tiny server:
//   1. Listens on PORT (default 3000) so the host sees the app as up.
//   2. Answers GET / and GET /health with bot status JSON.
//   3. Self-pings its public URL every few minutes (KEEP_ALIVE_URL,
//      or RENDER_EXTERNAL_URL which Render sets automatically) to
//      reduce sleeping on free tiers.
//
// Note: some free tiers still sleep despite self-pings. For true 24/7,
// also ping the /health URL from an external monitor such as
// UptimeRobot, or use a paid/worker plan.
const http = require('http');
const config = require('../config');

const startedAt = Date.now();

function status() {
  return {
    ok: true,
    bot: `${config.botName} ${config.botVersion}`,
    brand: config.brand,
    dev: config.ownerName,
    status: 'online',
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
  };
}

function startKeepAlive() {
  const port =
    process.env.PORT !== undefined ? Number(process.env.PORT) : 3000;

  const server = http.createServer((req, res) => {
    if (req.url === '/' || req.url === '/health' || req.url === '/ping') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(status()));
      return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'not found' }));
  });

  server.on('error', (error) => {
    console.error('Keep-alive server error:', error.message);
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`🌐 Keep-alive server listening on port ${port} (GET /health)`);
  });

  // Self-ping to stay awake on free tiers.
  const publicUrl = (
    process.env.KEEP_ALIVE_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    ''
  ).replace(/\/+$/, '');
  const intervalMinutes = Math.max(
    1,
    Number(process.env.KEEP_ALIVE_INTERVAL_MINUTES) || 10
  );

  if (publicUrl) {
    const ping = async () => {
      try {
        await fetch(`${publicUrl}/health`);
        console.log(`💓 Keep-alive ping -> ${publicUrl}/health`);
      } catch (error) {
        console.log('Keep-alive ping failed:', error.message);
      }
    };
    const timer = setInterval(ping, intervalMinutes * 60 * 1000);
    if (timer.unref) timer.unref();
    console.log(
      `💓 Keep-alive self-ping every ${intervalMinutes} min -> ${publicUrl}/health`
    );
  } else {
    console.log(
      '💡 Set KEEP_ALIVE_URL=https://your-app-url to enable keep-alive self-ping'
    );
  }

  return server;
}

module.exports = { startKeepAlive, status };
