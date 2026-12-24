async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
  const response = await fetch(url, {
    ...options,
    headers: { 'user-agent': 'ADEZ-WhatsApp-Bot/2.0', accept: 'application/json', ...(options.headers || {}) },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response;
}

async function fetchJson(url, options, timeoutMs) {
  const response = await fetchWithTimeout(url, options, timeoutMs);
  return response.json();
}

async function fetchText(url, options, timeoutMs) {
  const response = await fetchWithTimeout(url, options, timeoutMs);
  return response.text();
}

const pick = (items) => items[Math.floor(Math.random() * items.length)];
const truncate = (text, max = 3500) => (text.length > max ? `${text.slice(0, max)}…` : text);

module.exports = { fetchJson, fetchText, pick, truncate };
