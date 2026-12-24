const fs = require('fs');
const path = require('path');

function loadPlugins(dir = path.join(__dirname, '..', 'plugins')) {
  const plugins = new Map();
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const plugin = require(path.join(dir, file));
    const commands = Array.isArray(plugin.command) ? plugin.command : [plugin.command];
    for (const command of commands) plugins.set(command.toLowerCase(), plugin);
  }
  return plugins;
}

function parseCommand(text, prefixes) {
  if (!text) return null;
  const prefix = prefixes.find((p) => text.startsWith(p));
  if (!prefix) return null;
  const body = text.slice(prefix.length).trim();
  if (!body) return null;
  const [name, ...args] = body.split(/\s+/);
  return { prefix, name: name.toLowerCase(), args, query: args.join(' ') };
}

module.exports = { loadPlugins, parseCommand };
