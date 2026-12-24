const config = require('../config');

const MENUS = {
  main: {
    text: `🤖 *${config.botName} ${config.botVersion}*\nDev: ${config.ownerName} • ${config.brand}\n\nTap a button below 👇`,
    buttons: [
      ['.buttons ai', '🤖 AI Menu'],
      ['.buttons fun', '🎮 Fun Menu'],
      ['.buttons tools', '🛠️ Tools Menu'],
    ],
  },
  ai: {
    text: '🤖 *AI Menu*\nTap a button, or type your own question with .ai',
    buttons: [
      ['.ai What is the capital of Kenya?', '💬 Ask AI'],
      ['.imagine a lion in Nairobi at sunset', '🎨 Imagine'],
      ['.translate sw hello friend', '🌍 Translate'],
    ],
  },
  fun: {
    text: '🎮 *Fun Menu*\nTap a button 👇',
    buttons: [
      ['.joke', '😂 Joke'],
      ['.quote', '💬 Quote'],
      ['.dice', '🎲 Dice'],
    ],
  },
  tools: {
    text: '🛠️ *Tools Menu*\nTap a button 👇',
    buttons: [
      ['.weather Nairobi', '🌤️ Weather'],
      ['.calc 25*4+10', '🧮 Calculator'],
      ['.time', '🕒 Time'],
    ],
  },
  group: {
    text: '👥 *Group Menu*\nTap a button 👇',
    buttons: [
      ['.groupinfo', '👥 Group Info'],
      ['.admins', '👑 Admins'],
      ['.members', '👤 Members'],
    ],
  },
};

async function sendButtons(ctx, menu) {
  const buttons = menu.buttons.map(([buttonId, displayText]) => ({
    buttonId,
    buttonText: { displayText },
    type: 1,
  }));
  try {
    return await ctx.sock.sendMessage(ctx.jid, {
      text: menu.text,
      footer: `${config.brand} • +${config.ownerNumber}`,
      buttons,
      headerType: 1,
    }, { quoted: ctx.msg });
  } catch {
    // Some WhatsApp versions hide buttons from unofficial bots.
    // Fall back to tappable-looking text commands that always work.
    const fallback = menu.buttons.map(([id, label]) => `${label}\n${id}`).join('\n\n');
    return ctx.reply(`${menu.text}\n\n${fallback}`);
  }
}

async function sendList(ctx) {
  const sections = [
    {
      title: '🤖 AI & Search',
      rows: [
        { title: 'Ask AI', description: '.ai <question>', rowId: '.ai What can you do?' },
        { title: 'Play Song', description: '.play <song>', rowId: '.play Diamond Platnumz' },
        { title: 'Video', description: '.video <name>', rowId: '.video funny cats' },
        { title: 'News', description: 'Latest Africa news', rowId: '.news' },
      ],
    },
    {
      title: '🎮 Fun & Media',
      rows: [
        { title: 'Joke', description: 'Random joke', rowId: '.joke' },
        { title: 'Quote', description: 'Random quote', rowId: '.quote' },
        { title: 'Cat', description: 'Random cat photo', rowId: '.cat' },
        { title: 'Dog', description: 'Random dog photo', rowId: '.dog' },
      ],
    },
    {
      title: '🛠️ Tools & Group',
      rows: [
        { title: 'Weather', description: '.weather <city>', rowId: '.weather Nairobi' },
        { title: 'Crypto', description: 'Bitcoin price', rowId: '.crypto btc' },
        { title: 'Group Info', description: 'Group details', rowId: '.groupinfo' },
        { title: 'Owner', description: 'Developer contact', rowId: '.owner' },
      ],
    },
  ];
  try {
    return await ctx.sock.sendMessage(ctx.jid, {
      text: `🤖 *${config.botName} ${config.botVersion}*\nChoose a command from the list 👇`,
      footer: `${config.brand} • Dev: ${config.ownerName}`,
      title: 'A.T.D XMD Menu',
      buttonText: '📋 Open Menu',
      sections,
    }, { quoted: ctx.msg });
  } catch {
    return ctx.reply('📋 *Menu*\nType .menu for all commands, or .buttons for button menus.');
  }
}

module.exports = {
  command: ['buttons', 'button', 'list', 'listmenu', 'btn'],
  category: 'General',
  description: 'Button and list menus',
  menus: MENUS,
  async execute(ctx) {
    if (ctx.command === 'list' || ctx.command === 'listmenu') return sendList(ctx);
    const key = (ctx.args[0] || 'main').toLowerCase();
    return sendButtons(ctx, MENUS[key] || MENUS.main);
  },
};
