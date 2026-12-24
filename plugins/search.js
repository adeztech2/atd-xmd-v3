const { fetchJson, fetchText, truncate } = require('../lib/http');

const coins = { btc: 'bitcoin', bitcoin: 'bitcoin', eth: 'ethereum', ethereum: 'ethereum', sol: 'solana', solana: 'solana', doge: 'dogecoin', xrp: 'ripple', bnb: 'binancecoin', usdt: 'tether' };
const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<[^>]+>/g, '').trim();

module.exports = {
  command: ['wiki', 'wikipedia', 'github', 'npm', 'news', 'bible', 'crypto', 'coinprice', 'forex', 'exchange', 'ip', 'ytsearch', 'search'],
  category: 'Search',
  description: 'Search and information',
  async execute(ctx) {
    const { command, query, args, reply } = ctx;
    switch (command) {
      case 'wiki': case 'wikipedia': {
        if (!query) return reply('Use: .wiki Kenya');
        const data = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query.replace(/ /g, '_'))}`);
        return reply(`📚 *${data.title}*\n${truncate(data.extract || 'No summary found.', 1200)}\n${data.content_urls?.desktop?.page || ''}`);
      }
      case 'github': {
        if (!args[0]) return reply('Use: .github octocat');
        const u = await fetchJson(`https://api.github.com/users/${encodeURIComponent(args[0])}`);
        return reply(`🐙 *${u.name || u.login}*\n@${u.login}\n${u.bio || ''}\nRepos: ${u.public_repos} | Followers: ${u.followers}\n${u.html_url}`);
      }
      case 'npm': {
        if (!query) return reply('Use: .npm baileys');
        const data = await fetchJson(`https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}&size=3`);
        if (!data.objects.length) return reply('No npm package found.');
        return reply(data.objects.map((o) => `📦 *${o.package.name}* v${o.package.version}\n${o.package.description || ''}\nhttps://www.npmjs.com/package/${o.package.name}`).join('\n\n'));
      }
      case 'news': {
        const xml = await fetchText('https://feeds.bbci.co.uk/news/world/africa/rss.xml');
        const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 5).map((m) => {
          const title = decode((m[1].match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
          const link = decode((m[1].match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '');
          return `📰 *${title}*\n${link}`;
        });
        return reply(items.join('\n\n') || 'No news found.');
      }
      case 'bible': {
        const ref = query || 'John 3:16';
        const data = await fetchJson(`https://bible-api.com/${encodeURIComponent(ref)}`);
        return reply(`✝️ *${data.reference}*\n${truncate(data.text.trim(), 1500)}`);
      }
      case 'crypto': case 'coinprice': {
        const id = coins[(args[0] || 'btc').toLowerCase()] || (args[0] || 'bitcoin').toLowerCase();
        const data = await fetchJson(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=usd,kes`);
        if (!data[id]) return reply('Coin not found. Try: .crypto btc');
        return reply(`🪙 *${id}*\nUSD: $${data[id].usd}\nKES: KSh ${data[id].kes}`);
      }
      case 'forex': case 'exchange': {
        const from = (args[0] || 'USD').toUpperCase();
        const to = (args[1] || 'KES').toUpperCase();
        const amount = Number(args[2]) || 1;
        const data = await fetchJson(`https://open.er-api.com/v6/latest/${from}`);
        if (!data.rates?.[to]) return reply('Currency not found. Example: .forex USD KES 100');
        return reply(`💱 ${amount} ${from} = *${(amount * data.rates[to]).toFixed(2)} ${to}*`);
      }
      case 'ip': {
        if (!args[0]) return reply('Use: .ip 8.8.8.8');
        const data = await fetchJson(`https://ipapi.co/${encodeURIComponent(args[0])}/json/`);
        if (data.error) return reply('IP not found.');
        return reply(`🌐 *${data.ip}*\n${data.city}, ${data.region}, ${data.country_name}\nISP: ${data.org || 'Unknown'}`);
      }
      case 'ytsearch': case 'search': {
        if (!query) return reply('Use: .ytsearch Diamond Platnumz');
        const yts = require('yt-search');
        const result = await yts(query);
        const videos = result.videos.slice(0, 5);
        if (!videos.length) return reply('Nothing found.');
        return reply(videos.map((v, i) => `${i + 1}. *${v.title}* (${v.timestamp})\n${v.url}`).join('\n\n'));
      }
      default: return reply('Unknown search command. Try .menu');
    }
  },
};
