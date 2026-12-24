const { fetchJson, pick } = require('../lib/http');

const truths = [
  'What is your biggest fear?', 'What is the most embarrassing thing you have done?',
  'Who was your first crush?', 'What secret have you never told anyone?',
  'What is one thing you wish you could change about yourself?',
];
const dares = [
  'Send a voice note singing your favourite song.', 'Text your best friend "I miss you" right now.',
  'Change your profile picture for 1 hour.', 'Send the 5th photo in your gallery.',
  'Speak in an accent for the next 10 minutes.',
];
const riddles = [
  ['I speak without a mouth and hear without ears. What am I?', 'An echo'],
  ['What has keys but cannot open a lock?', 'A piano'],
  ['What gets wetter the more it dries?', 'A towel'],
  ['What has a head and a tail but no body?', 'A coin'],
];
const compliments = [
  'You have great energy today ✨', 'You are smarter than you think 💡',
  'Your smile can fix a bad day 😊', 'You are doing better than you know 💪',
];
const answers = ['Yes ✅', 'No ❌', 'Maybe 🤔', 'Ask again later', 'Definitely yes!', 'I doubt it', 'Signs point to yes'];

module.exports = {
  command: ['joke', 'quote', 'advice', 'fact', 'truth', 'dare', 'riddle', 'compliment', '8ball', 'flip', 'coin', 'dice', 'roll', 'love', 'rate', 'choose', 'pick'],
  category: 'Fun',
  description: 'Fun commands',
  async execute(ctx) {
    const { command, query, args, reply } = ctx;
    switch (command) {
      case 'joke': {
        try {
          const data = await fetchJson('https://icanhazdadjoke.com/');
          return reply(`😂 ${data.joke}`);
        } catch { return reply('😂 Why did the phone go to school? To improve its contacts!'); }
      }
      case 'quote': {
        const data = await fetchJson('https://zenquotes.io/api/random');
        return reply(`💬 "${data[0].q}"\n— ${data[0].a}`);
      }
      case 'advice': {
        const data = await fetchJson('https://api.adviceslip.com/advice');
        return reply(`💡 ${data.slip.advice}`);
      }
      case 'fact': {
        const data = await fetchJson('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en');
        return reply(`🧠 ${data.text}`);
      }
      case 'truth': return reply(`🤫 *Truth:* ${pick(truths)}`);
      case 'dare': return reply(`🔥 *Dare:* ${pick(dares)}`);
      case 'riddle': { const [q, a] = pick(riddles); return reply(`🧩 ${q}\n\nAnswer: ||${a}||`); }
      case 'compliment': return reply(pick(compliments));
      case '8ball': return reply(query ? `🎱 ${pick(answers)}` : 'Use: .8ball <question>');
      case 'flip': case 'coin': return reply(`🪙 ${pick(['Heads', 'Tails'])}`);
      case 'dice': case 'roll': return reply(`🎲 You rolled: ${1 + Math.floor(Math.random() * 6)}`);
      case 'love': {
        if (!query) return reply('Use: .love Arnold + Mary');
        let hash = 0; for (const c of query.toLowerCase()) hash += c.charCodeAt(0);
        return reply(`❤️ Love meter for *${query}*: ${hash % 101}%`);
      }
      case 'rate': return reply(query ? `⭐ *${query}* is ${Math.floor(Math.random() * 101)}/100` : 'Use: .rate <thing>');
      case 'choose': case 'pick': {
        const options = query.split(/\s+or\s+|,/i).map((x) => x.trim()).filter(Boolean);
        return reply(options.length > 1 ? `👉 I choose: *${pick(options)}*` : 'Use: .choose tea or coffee');
      }
      default: return reply('Unknown fun command. Try .menu');
    }
  },
};
