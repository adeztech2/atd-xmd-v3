const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'data.json');
let data = { groups: {} };
try {
  if (fs.existsSync(file)) data = JSON.parse(fs.readFileSync(file, 'utf8'));
} catch { data = { groups: {} }; }

function save() {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function group(jid) {
  if (!data.groups[jid]) data.groups[jid] = {};
  return data.groups[jid];
}

function setGroup(jid, key, value) {
  group(jid)[key] = value;
  save();
  return value;
}

module.exports = { data, group, setGroup, save };
