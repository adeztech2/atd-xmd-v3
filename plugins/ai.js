const { fetchText, truncate } = require('../lib/http');

module.exports = {
  command: ['ai', 'gpt', 'ask', 'chatgpt'],
  category: 'AI',
  description: 'Ask AI a question',
  async execute({ query, reply }) {
    if (!query) return reply('Use: .ai What is the capital of Kenya?');
    const answer = await fetchText(
      `https://text.pollinations.ai/${encodeURIComponent(query)}`,
      {},
      45000
    );
    return reply(`🤖 ${truncate(answer.trim(), 3000)}`);
  },
};
