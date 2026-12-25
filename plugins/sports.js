// Sports via TheSportsDB free API (key 3). Clear errors on failure.
const API = 'https://www.thesportsdb.com/api/v1/json/123';
const cmd = (name, description, execute) => ({
  name, category: 'Sports', permission: 'user', description,
  async execute(ctx) { try { await execute(ctx); } catch (e) { await ctx.reply(`❌ ${name} failed: ${e.message}`); } },
});
async function api(path) {
  const res = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`TheSportsDB ${res.status}`);
  return res.json();
}
const eventLine = (e) => `${e.dateEvent} ${e.strHomeTeam} ${e.intHomeScore ?? '-'} : ${e.intAwayScore ?? '-'} ${e.strAwayTeam}`;
async function leagueEvents(leagueId, next = true) {
  const data = await api(`events${next ? 'next' : 'past'}league.php?id=${leagueId}`);
  return data.events || [];
}
const LEAGUES = { epl: 4328, laliga: 4335, ucl: 4480, seriea: 4332, bundesliga: 4331, kpl: 4683, nba: 4387 };
const leagueCmd = (name, label) => cmd(name, `${label} fixtures/results`, async ({ reply }) => {
  const [next, past] = await Promise.all([
    leagueEvents(LEAGUES[name], true).catch(() => []),
    leagueEvents(LEAGUES[name], false).catch(() => []),
  ]);
  if (!next.length && !past.length) throw new Error(`no ${label} data available right now`);
  await reply(`⚽ *${label}*\nRecent:\n${past.slice(0, 5).map(eventLine).join('\n') || '-'}\n\nUpcoming:\n${next.slice(0, 5).map(eventLine).join('\n') || '-'}`);
});

export default [
  cmd('livescore', 'Live scores today', async ({ reply }) => {
    const today = new Date().toISOString().slice(0, 10);
    const data = await api(`eventsday.php?d=${today}&s=Soccer`);
    const events = (data.events || []).slice(0, 15);
    if (!events.length) return reply(`⚽ No soccer matches listed for ${today}`);
    await reply(`⚽ *Matches ${today}*\n${events.map(eventLine).join('\n')}`);
  }),
  cmd('fixtures', 'Fixtures for team/league (.fixtures Arsenal)', async (ctx) => {
    if (!ctx.query) return ctx.reply('❌ Usage: .fixtures Arsenal');
    const data = await api(`searchteams.php?t=${encodeURIComponent(ctx.query)}`);
    const team = data.teams?.[0];
    if (!team) throw new Error(`team not found: ${ctx.query}`);
    const events = (await api(`eventsnext.php?id=${team.idTeam}`)).events || [];
    if (!events.length) return ctx.reply(`⚽ No upcoming fixtures for ${team.strTeam}`);
    await ctx.reply(`⚽ *${team.strTeam} fixtures*\n${events.slice(0, 8).map(eventLine).join('\n')}`);
  }),
  cmd('standings', 'League table (.standings epl)', async (ctx) => {
    const keyName = (ctx.args[0] || 'epl').toLowerCase();
    const id = LEAGUES[keyName];
    if (!id) return ctx.reply(`❌ Usage: .standings ${Object.keys(LEAGUES).join('/')}`);
    const season = new Date().getFullYear();
    let data = await api(`lookuptable.php?l=${id}&s=${season}-${season + 1}`).catch(() => ({}));
    if (!data.table?.length) data = await api(`lookuptable.php?l=${id}&s=${season - 1}-${season}`);
    const table = data.table || [];
    if (!table.length) throw new Error('table unavailable right now');
    await ctx.reply(`🏆 *${keyName.toUpperCase()} table*\n${table.slice(0, 12).map((t) => `${t.intRank}. ${t.strTeam} - ${t.intPoints} pts`).join('\n')}`);
  }),
  cmd('topscorers', 'Top scorers info', async (ctx) => {
    const keyName = (ctx.args[0] || 'epl').toLowerCase();
    const id = LEAGUES[keyName];
    if (!id) return ctx.reply('❌ Usage: .topscorers epl');
    const data = await api(`lookuptopscorers.php?l=${id}`).catch(() => ({}));
    const scorers = data.topscorers || data.players || [];
    if (!scorers.length) throw new Error('top scorers unavailable on free API for this league');
    await ctx.reply(`👟 *Top scorers ${keyName.toUpperCase()}*\n${scorers.slice(0, 10).map((s, i) => `${i + 1}. ${s.strPlayer} - ${s.intGoals ?? s.goals ?? ''}`).join('\n')}`);
  }),
  leagueCmd('epl', 'Premier League'),
  leagueCmd('laliga', 'La Liga'),
  leagueCmd('ucl', 'Champions League'),
  leagueCmd('seriea', 'Serie A'),
  leagueCmd('bundesliga', 'Bundesliga'),
  cmd('kpl', 'Kenyan Premier League', async ({ reply }) => {
    let events = await leagueEvents(LEAGUES.kpl, true).catch(() => []);
    let past = await leagueEvents(LEAGUES.kpl, false).catch(() => []);
    if (!events.length && !past.length) {
      const data = await api('search_all_leagues.php?c=Kenya&s=Soccer').catch(() => ({}));
      const league = (data.countrys || data.leagues || [])[0];
      if (league) {
        events = await leagueEvents(league.idLeague, true).catch(() => []);
        past = await leagueEvents(league.idLeague, false).catch(() => []);
      }
    }
    if (!events.length && !past.length) throw new Error('KPL data unavailable on free API right now');
    await reply(`🇰🇪 *Kenyan Premier League*\nRecent:\n${past.slice(0, 5).map(eventLine).join('\n') || '-'}\n\nUpcoming:\n${events.slice(0, 5).map(eventLine).join('\n') || '-'}`);
  }),
  leagueCmd('nba', 'NBA'),
  cmd('f1', 'Formula 1 races', async ({ reply }) => {
    const data = await api('eventsnextleague.php?id=4370').catch(() => ({}));
    const past = await api('eventspastleague.php?id=4370').catch(() => ({}));
    const next = data.events || []; const done = past.events || [];
    if (!next.length && !done.length) throw new Error('F1 data unavailable right now');
    await reply(`🏎️ *Formula 1*\nRecent:\n${done.slice(0, 5).map((e) => `${e.dateEvent} ${e.strEvent}`).join('\n') || '-'}\n\nUpcoming:\n${next.slice(0, 5).map((e) => `${e.dateEvent} ${e.strEvent}`).join('\n') || '-'}`);
  }),
  cmd('cricket', 'Cricket matches today', async ({ reply }) => {
    const today = new Date().toISOString().slice(0, 10);
    const data = await api(`eventsday.php?d=${today}&s=Cricket`);
    const events = (data.events || []).slice(0, 12);
    if (!events.length) return reply(`🏏 No cricket matches listed for ${today}`);
    await reply(`🏏 *Cricket ${today}*\n${events.map((e) => `${e.strHomeTeam} vs ${e.strAwayTeam}`).join('\n')}`);
  }),
  cmd('tennis', 'Tennis matches today', async ({ reply }) => {
    const today = new Date().toISOString().slice(0, 10);
    const data = await api(`eventsday.php?d=${today}&s=Tennis`);
    const events = (data.events || []).slice(0, 12);
    if (!events.length) return reply(`🎾 No tennis matches listed for ${today}`);
    await reply(`🎾 *Tennis ${today}*\n${events.map((e) => e.strEvent).join('\n')}`);
  }),
  cmd('teaminfo', 'Team information (.teaminfo Arsenal)', async (ctx) => {
    if (!ctx.query) return ctx.reply('❌ Usage: .teaminfo Arsenal');
    const data = await api(`searchteams.php?t=${encodeURIComponent(ctx.query)}`);
    const t = data.teams?.[0];
    if (!t) throw new Error(`team not found: ${ctx.query}`);
    await ctx.reply(`⚽ *${t.strTeam}*\nLeague: ${t.strLeague}\nStadium: ${t.strStadium || '-'}\nFounded: ${t.intFormedYear || '-'}\n${(t.strDescriptionEN || '').slice(0, 600)}`);
  }),
  cmd('playerinfo', 'Player information (.playerinfo Saka)', async (ctx) => {
    if (!ctx.query) return ctx.reply('❌ Usage: .playerinfo Bukayo Saka');
    const data = await api(`searchplayers.php?p=${encodeURIComponent(ctx.query)}`);
    const p = data.player?.[0];
    if (!p) throw new Error(`player not found: ${ctx.query}`);
    await ctx.reply(`👤 *${p.strPlayer}*\nTeam: ${p.strTeam || '-'}\nPosition: ${p.strPosition || '-'}\nNationality: ${p.strNationality || '-'}\nBorn: ${p.dateBorn || '-'}`);
  }),
  cmd('transfers', 'Transfer news', async (ctx) => {
    const { fetchPublic } = await import('../lib/net.js');
    const topic = ctx.query.trim() || 'football transfers';
    const res = await fetchPublic(
      `https://news.google.com/rss/search?q=${encodeURIComponent(topic)}&hl=en&gl=KE&ceid=KE:en`,
      {}, 5 * 1024 * 1024);
    const titles = [...res.buffer.toString('utf8').matchAll(/<item>.*?<title>(.*?)<\/title>/gs)]
      .slice(0, 8).map((m) => m[1].replace(/<!\[CDATA\[|\]\]>/g, ''));
    if (!titles.length) throw new Error('no transfer news found');
    await ctx.reply(`🔁 *Transfers*\n${titles.map((t, i) => `${i + 1}. ${t}`).join('\n')}`);
  }),
  cmd('sportsnews', 'Sports headlines', async (ctx) => {
    const { fetchPublic } = await import('../lib/net.js');
    const topic = ctx.query.trim() || 'sports';
    const res = await fetchPublic(
      `https://news.google.com/rss/search?q=${encodeURIComponent(topic)}&hl=en&gl=KE&ceid=KE:en`,
      {}, 5 * 1024 * 1024);
    const titles = [...res.buffer.toString('utf8').matchAll(/<item>.*?<title>(.*?)<\/title>/gs)]
      .slice(0, 8).map((m) => m[1].replace(/<!\[CDATA\[|\]\]>/g, ''));
    if (!titles.length) throw new Error('no sports news found');
    await ctx.reply(`📰 *Sports news*\n${titles.map((t, i) => `${i + 1}. ${t}`).join('\n')}`);
  }),
  cmd('matchstats', 'Recent results for team (.matchstats Arsenal)', async (ctx) => {
    if (!ctx.query) return ctx.reply('❌ Usage: .matchstats Arsenal');
    const data = await api(`searchteams.php?t=${encodeURIComponent(ctx.query)}`);
    const team = data.teams?.[0];
    if (!team) throw new Error(`team not found: ${ctx.query}`);
    const events = (await api(`eventslast.php?id=${team.idTeam}`)).results || [];
    if (!events.length) return ctx.reply(`⚽ No recent results for ${team.strTeam}`);
    let w = 0; let d = 0; let l = 0;
    for (const e of events) {
      const home = e.strHomeTeam === team.strTeam;
      const gf = Number(home ? e.intHomeScore : e.intAwayScore);
      const ga = Number(home ? e.intAwayScore : e.intHomeScore);
      if (gf > ga) w++; else if (gf === ga) d++; else l++;
    }
    await ctx.reply(`📊 *${team.strTeam} form* (last ${events.length}): W${w} D${d} L${l}\n${events.slice(0, 6).map(eventLine).join('\n')}`);
  }),
  cmd('nextmatch', 'Next match for team (.nextmatch Arsenal)', async (ctx) => {
    if (!ctx.query) return ctx.reply('❌ Usage: .nextmatch Arsenal');
    const data = await api(`searchteams.php?t=${encodeURIComponent(ctx.query)}`);
    const team = data.teams?.[0];
    if (!team) throw new Error(`team not found: ${ctx.query}`);
    const events = (await api(`eventsnext.php?id=${team.idTeam}`)).events || [];
    if (!events.length) return ctx.reply(`⚽ No upcoming match listed for ${team.strTeam}`);
    const e = events[0];
    await ctx.reply(`⚽ *Next match*\n${e.strHomeTeam} vs ${e.strAwayTeam}\n📅 ${e.dateEvent} ${e.strTime || ''}\n🏆 ${e.strLeague || ''}`);
  }),
];
