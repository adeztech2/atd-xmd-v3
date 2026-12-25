import { legacyCard } from '../lib/brand.js';

export function buildMsg(title, lines = [], footer = '👑 *ADEZ XMD*') {
    const body = lines.map(l => `${l}`).join('\n');
    return `${legacyCard(`${title}`, `${body}`)}> ${footer}`;
}

export function buildLine(msg, footer = '👑 *ADEZ XMD*') {
    return `${msg}
━━━━━━━━━━
> ${footer}`;
}

export function buildError(title, err, footer = '👑 *ADEZ XMD*') {
    const msg = err instanceof Error ? err.message : String(err);
    return `${legacyCard(`${title} ERROR`, `${msg}`)}> ${footer}`;
}

export function buildList(title, items = [], footer = '👑 *ADEZ XMD*') {
    const body = items.map((item, i) => `${i + 1}. ${item}`).join('\n');
    return `${legacyCard(`${title}`, `${body}`)}> ${footer}`;
}

export function buildField(title, fields = {}, footer = '👑 *ADEZ XMD*') {
    const body = Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join('\n');
    return `${legacyCard(`${title}`, `${body}`)}> ${footer}`;
}

export function buildUsage(cmd, usage, example, footer = '👑 *ADEZ XMD*') {
    return `${legacyCard(`${cmd.toUpperCase()}`, `Usage: ${usage}
Example: ${example}`)}> ${footer}`;
}
