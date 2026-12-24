const crypto = require('crypto');
const { fetchJson, fetchText, truncate } = require('../lib/http');

const weatherCodes = { 0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 80: 'Rain showers', 81: 'Rain showers', 82: 'Heavy showers', 95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Thunderstorm with hail' };

module.exports = {
  command: ['calc', 'math', 'time', 'date', 'weather', 'define', 'dictionary', 'translate', 'tr', 'qr', 'qrcode', 'shorten', 'shorturl', 'password', 'uuid', 'base64', 'encode', 'decode', 'reverse', 'upper', 'lower', 'count', 'age', 'bmi', 'percentage', 'percent'],
  category: 'Tools',
  description: 'Useful tools',
  async execute(ctx) {
    const { command, query, args, reply, replyImage } = ctx;
    switch (command) {
      case 'calc': case 'math': {
        if (!query || !/^[0-9+\-*/(). %^]+$/.test(query)) return reply('Use: .calc 25*4+10');
        try {
          const result = Function(`"use strict"; return (${query.replace(/\^/g, '**')})`)();
          return reply(`🧮 ${query} = *${result}*`);
        } catch { return reply('That calculation is not valid.'); }
      }
      case 'time': return reply(`🕒 ${new Date().toLocaleString('en-KE', { timeZone: 'Africa/Nairobi', dateStyle: 'full', timeStyle: 'medium' })} (Nairobi)`);
      case 'date': return reply(`📅 ${new Date().toLocaleDateString('en-KE', { timeZone: 'Africa/Nairobi', dateStyle: 'full' })}`);
      case 'weather': {
        const city = query || 'Nairobi';
        const geo = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`);
        if (!geo.results?.length) return reply(`City not found: ${city}`);
        const place = geo.results[0];
        const data = await fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`);
        const c = data.current;
        return reply(`🌤️ *${place.name}, ${place.country}*\n${weatherCodes[c.weather_code] || 'Weather'}\nTemperature: ${c.temperature_2m}°C\nHumidity: ${c.relative_humidity_2m}%\nWind: ${c.wind_speed_10m} km/h`);
      }
      case 'define': case 'dictionary': {
        if (!query) return reply('Use: .define hello');
        const data = await fetchJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(args[0])}`);
        const meaning = data[0].meanings[0];
        return reply(`📖 *${data[0].word}* (${meaning.partOfSpeech})\n${meaning.definitions[0].definition}`);
      }
      case 'translate': case 'tr': {
        const [target, ...words] = args;
        if (!target || !words.length) return reply('Use: .translate sw hello friend\n(sw = Swahili, en = English, fr = French)');
        const text = words.join(' ');
        const data = await fetchJson(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(text)}`);
        const translated = data[0].map((part) => part[0]).join('');
        return reply(`🌍 *${target}:* ${translated}`);
      }
      case 'qr': case 'qrcode': {
        if (!query) return reply('Use: .qr https://example.com');
        return replyImage(`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(query)}`, `QR code for: ${query}`);
      }
      case 'shorten': case 'shorturl': {
        if (!/^https?:\/\//i.test(query)) return reply('Use: .shorten https://example.com');
        const short = await fetchText(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(query)}`);
        return reply(`🔗 ${short.trim()}`);
      }
      case 'password': {
        const length = Math.min(Math.max(parseInt(args[0]) || 16, 8), 64);
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
        let password = '';
        for (let i = 0; i < length; i++) password += chars[crypto.randomInt(chars.length)];
        return reply(`🔐 Your password:\n${password}`);
      }
      case 'uuid': return reply(`🆔 ${crypto.randomUUID()}`);
      case 'encode': case 'base64': return reply(query ? Buffer.from(query).toString('base64') : 'Use: .encode hello');
      case 'decode': return reply(query ? Buffer.from(query, 'base64').toString('utf8') : 'Use: .decode aGVsbG8=');
      case 'reverse': return reply(query ? [...query].reverse().join('') : 'Use: .reverse hello');
      case 'upper': return reply(query ? query.toUpperCase() : 'Use: .upper hello');
      case 'lower': return reply(query ? query.toLowerCase() : 'Use: .lower HELLO');
      case 'count': return reply(query ? `Characters: ${query.length}\nWords: ${query.trim().split(/\s+/).length}` : 'Use: .count your text');
      case 'age': {
        const birth = new Date(query);
        if (!query || Number.isNaN(birth.getTime())) return reply('Use: .age 2000-01-15');
        const now = new Date();
        let age = now.getFullYear() - birth.getFullYear();
        if (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate())) age--;
        return reply(`🎂 Age: *${age} years*`);
      }
      case 'bmi': {
        const [weight, height] = args.map(Number);
        if (!weight || !height) return reply('Use: .bmi 70 1.75  (kg and metres)');
        const bmi = weight / (height * height);
        return reply(`⚖️ BMI: *${bmi.toFixed(1)}*`);
      }
      case 'percentage': case 'percent': {
        const [part, total] = args.map(Number);
        if (!total) return reply('Use: .percent 25 200');
        return reply(`📊 ${part} of ${total} = *${((part / total) * 100).toFixed(2)}%*`);
      }
      default: return reply(truncate('Unknown tool. Try .menu'));
    }
  },
};
