const SCORE_BASE = 'https://site.api.espn.com/apis/site/v2/sports';
const SCORE_FALLBACK = 'https://site.web.api.espn.com/apis/site/v2/sports';
const TABLE_BASE = 'https://site.api.espn.com/apis/v2/sports';
const TABLE_FALLBACK = 'https://site.web.api.espn.com/apis/v2/sports';
const ARG_LEAGUE = 'soccer/arg.1';
const LEAGUES = [
  { id: 'arg.1', path: 'soccer/arg.1', name: 'LIGA PROFESIONAL', icon: '🇦🇷' },
  { id: 'arg.copa', path: 'soccer/arg.copa', name: 'COPA ARGENTINA', icon: '🏆', isCup: true },
  { id: 'eng.1', path: 'soccer/eng.1', name: 'PREMIER LEAGUE', icon: '🏴' },
  { id: 'eng.league_cup', path: 'soccer/eng.league_cup', name: 'EFL CUP', icon: '🏆', isCup: true },
  { id: 'esp.1', path: 'soccer/esp.1', name: 'LA LIGA', icon: '🇪🇸' },
  { id: 'esp.copa_del_rey', path: 'soccer/esp.copa_del_rey', name: 'COPA DEL REY', icon: '🏆', isCup: true },
  { id: 'ita.1', path: 'soccer/ita.1', name: 'SERIE A', icon: '🇮🇹' },
  { id: 'ita.coppa_italia', path: 'soccer/ita.coppa_italia', name: 'COPPA ITALIA', icon: '🏆', isCup: true },
  { id: 'usa.1', path: 'soccer/usa.1', name: 'MLS', icon: '🇺🇸' },
  { id: 'bra.1', path: 'soccer/bra.1', name: 'BRASILEIRÃO', icon: '🇧🇷' },
  { id: 'bra.copa_do_brazil', path: 'soccer/bra.copa_do_brazil', name: 'COPA DO BRASIL', icon: '🏆', isCup: true },
  { id: 'uefa.champions', path: 'soccer/uefa.champions', name: 'CHAMPIONS LEAGUE', icon: '🏆' },
  { id: 'uefa.europa', path: 'soccer/uefa.europa', name: 'EUROPA LEAGUE', icon: '🟠' },
  { id: 'uefa.europa.conf', path: 'soccer/uefa.europa.conf', name: 'CONFERENCE LEAGUE', icon: '🟣' },
  { id: 'conmebol.libertadores', path: 'soccer/conmebol.libertadores', name: 'COPA LIBERTADORES', icon: '🌎' },
  { id: 'conmebol.sudamericana', path: 'soccer/conmebol.sudamericana', name: 'COPA SUDAMERICANA', icon: '🟡' }
];
const OFFICIAL_SCHEDULES = {
  '2026-11-03': {
    'uefa.champions': {
      label: 'JORNADA 4 · FASE DE LIGA',
      matches: [
        { home: 'Shakhtar Donetsk', away: 'Sporting CP', kickoff: '2026-11-03T17:45:00Z' },
        { home: 'Galatasaray', away: 'Stuttgart', kickoff: '2026-11-03T17:45:00Z' },
        { home: 'Atlético de Madrid', away: 'Bayern München', kickoff: '2026-11-03T20:00:00Z' },
        { home: 'Barcelona', away: 'Aston Villa', kickoff: '2026-11-03T20:00:00Z' },
        { home: 'Feyenoord', away: 'Inter', kickoff: '2026-11-03T20:00:00Z' },
        { home: 'Bodø/Glimt', away: 'Lille', kickoff: '2026-11-03T20:00:00Z' },
        { home: 'LASK', away: 'Slovan Bratislava', kickoff: '2026-11-03T20:00:00Z' },
        { home: 'Manchester United', away: 'Roma', kickoff: '2026-11-03T20:00:00Z' },
        { home: 'Villarreal', away: 'Paris Saint-Germain', kickoff: '2026-11-03T20:00:00Z' }
      ]
    }
  },
  '2026-11-21': {
    'conmebol.sudamericana': {
      label: 'FINAL · BARRANQUILLA',
      matches: [{ home: 'Boca Juniors', away: 'Atlético Mineiro' }]
    }
  },
  '2026-11-28': {
    'conmebol.libertadores': {
      label: 'FINAL · MONTEVIDEO',
      matches: [{ home: 'Estudiantes de La Plata', away: 'Palmeiras' }]
    }
  }
};
const TIME_ZONE = 'America/Argentina/Buenos_Aires';
const FOLLOWED_MATCHES_KEY = 'futbol-argentino-followed-v1';
function readLocalData(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return value ?? fallback;
  } catch { return fallback; }
}
function writeLocalData(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch (error) { console.warn('No se pudo guardar en este dispositivo.', error); }
}
function readFollowedMatches() {
  const value = readLocalData(FOLLOWED_MATCHES_KEY, []);
  return new Set(Array.isArray(value) ? value.map(String) : []);
}
const ALERTS_ENABLED_KEY = 'futbol-argentino-alerts-v1';
function notificationAvailable() { return typeof window !== 'undefined' && 'Notification' in window; }
function sendBrowserAlert(title, body) {
  if (!state.alertsEnabled || !notificationAvailable() || Notification.permission !== 'granted') return;
  try { new Notification(title, { body }); } catch (error) { console.warn('No se pudo mostrar el aviso.', error); }
}
function enableMatchAlerts() {
  if (!notificationAvailable()) { window.alert('Este navegador no permite notificaciones. Los avisos funcionan mientras la página esté abierta.'); return; }
  Notification.requestPermission().then(permission => {
    state.alertsEnabled = permission === 'granted';
    writeLocalData(ALERTS_ENABLED_KEY, state.alertsEnabled);
    renderMatches();
    if (state.alertsEnabled) window.alert('Avisos activados para los partidos que sigas.');
  });
}
function eventScore(event) {
  const { home, away } = getParticipants(event);
  return [home.score == null ? null : Number(home.score), away.score == null ? null : Number(away.score)];
}
function notifyFollowedMatchChanges(previous, current) {
  const before = new Map(previous.map(event => [String(event.id), event]));
  current.forEach(event => {
    const id = String(event.id || '');
    if (!id || !state.followedMatchIds.has(id)) return;
    const old = before.get(id);
    if (!old) return;
    const [oldHome, oldAway] = eventScore(old);
    const [home, away] = eventScore(event);
    const pair = getParticipants(event);
    const homeName = pair.home.team?.shortDisplayName || pair.home.team?.displayName || 'Local';
    const awayName = pair.away.team?.shortDisplayName || pair.away.team?.displayName || 'Visitante';
    if (home != null && away != null && (home > (Number(oldHome) || 0) || away > (Number(oldAway) || 0)))
      sendBrowserAlert('¡Gol! ' + homeName + ' ' + home + ' – ' + away + ' ' + awayName, 'Actualización del partido que estás siguiendo.');
    if (matchState(old) !== 'finished' && matchState(event) === 'finished')
      sendBrowserAlert('Final: ' + homeName + ' ' + (home ?? '–') + ' – ' + (away ?? '–') + ' ' + awayName, 'Terminó el partido que estás siguiendo.');
  });
}
function collectRedCardFingerprints(value, output = new Set()) {
  if (!value || typeof value !== 'object') return output;
  if (Array.isArray(value)) { value.forEach(item => collectRedCardFingerprints(item, output)); return output; }
  const text = Object.entries(value).filter(([,item]) => typeof item === 'string' || typeof item === 'number')
    .map(([key,item]) => key + ' ' + item).join(' ').toLocaleLowerCase('es');
  if (/red.?card|tarjeta roja|expuls|sent off/.test(text)) {
    const identity = value.id || value.guid || value.athlete?.displayName || value.player?.displayName || value.text || value.description || text;
    output.add(String(identity).slice(0, 180));
  }
  Object.values(value).forEach(item => collectRedCardFingerprints(item, output));
  return output;
}
function notifyMatchDetailChanges(matchId, summary, event) {
  const next = [...collectRedCardFingerprints(summary)];
  const previous = state.detailSnapshots[matchId];
  if (previous) {
    const known = new Set(previous);
    if (next.some(item => !known.has(item))) {
      const pair = getParticipants(event);
      sendBrowserAlert('Tarjeta roja', (pair.home.team?.shortDisplayName || 'Local') + ' vs ' + (pair.away.team?.shortDisplayName || 'Visitante') + ': se registró una expulsión.');
    }
  }
  state.detailSnapshots[matchId] = next;
}
async function refreshFollowedLiveCards(matches) {
  const tracked = matches.filter(event => {
    const id = String(event.id || '');
    return id && state.followedMatchIds.has(id) && id !== state.selectedMatchId && !state.cardFetches.has(id)
      && !id.startsWith('official-schedule-') && matchState(event) === 'live';
  });
  await Promise.all(tracked.map(async event => {
    const id = String(event.id);
    const league = LEAGUES.find(item => item.id === event._leagueId) || LEAGUES[0];
    state.cardFetches.add(id);
    try {
      const summary = await fetchFromEspn('/' + league.path + '/summary?event=' + encodeURIComponent(id) + '&region=ar&lang=es');
      notifyMatchDetailChanges(id, summary, event);
    } catch { /* Se vuelve a intentar en la próxima actualización del marcador. */ }
    finally { state.cardFetches.delete(id); }
  }));
}
function metricValue(statistics, aliases) {
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const names = aliases.map(normalize);
  const item = statistics.find(stat => names.includes(normalize(stat.name || stat.abbreviation || stat.displayName || stat.label)));
  return item ? (item.displayValue ?? item.value ?? item.display ?? '—') : '—';
}
function matchStats(summary, event) {
  const { home, away } = getParticipants(event);
  const source = summary?.boxscore?.teams || summary?.boxscore?.teamStats || [];
  const teams = Array.isArray(source) ? source : [];
  const getStats = (competitor, index) => {
    const id = String(competitor.team?.id || competitor.id || '');
    const found = teams.find(item => String(item.team?.id || item.id || '') === id) || teams[index];
    return Array.isArray(found?.statistics) ? found.statistics : [];
  };
  const sides = [getStats(home, 0), getStats(away, 1)];
  return [
    { label: 'Posesión', values: sides.map(items => metricValue(items, ['possessionPct','possession','possessionPercentage'])) },
    { label: 'Remates al arco', values: sides.map(items => metricValue(items, ['shotsOnTarget','shotsOnGoal','sot','onTarget'])) },
    { label: 'Faltas', values: sides.map(items => metricValue(items, ['foulsCommitted','fouls'])) }
  ];
}
function renderAdvancedStats(event) {
  const rows = matchStats(state.matchDetails, event);
  const hasData = rows.some(row => row.values.some(value => value !== '—' && value !== ''));
  const { home, away } = getParticipants(event);
  return '<section class="detail-section advanced-stats"><div class="detail-section-title"><h4>ESTADÍSTICAS</h4><span>' + (matchState(event) === 'live' ? 'EN VIVO · ACTUALIZA CADA MINUTO' : 'DEL PARTIDO') + '</span></div>'
    + '<div class="stats-head"><span></span><b>' + safe(home.team?.shortDisplayName || home.team?.displayName || 'Local') + '</b><b>' + safe(away.team?.shortDisplayName || away.team?.displayName || 'Visitante') + '</b></div>'
    + rows.map(row => '<div class="stats-row"><span>' + row.label + '</span><strong>' + safe(row.values[0]) + '</strong><strong>' + safe(row.values[1]) + '</strong></div>').join('')
    + (hasData ? '' : '<div class="detail-note">ESPN todavía no publicó estas estadísticas para el partido.</div>') + '</section>';
}


function headToHeadScore(competitor) {
  const score = competitor?.score;
  if (score && typeof score === 'object') return score.displayValue ?? score.value ?? '—';
  return score == null ? '—' : score;
}
function headToHeadDate(event) {
  const value = event?.date || getCompetition(event).date;
  if (!value) return 'FECHA A CONFIRMAR';
  return new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(value)).replace(/\./g, '');
}
function headToHeadLogo(competitor, name) {
  const team = competitor?.team || competitor || {};
  const logo = team.logo || team.logos?.[0]?.href;
  if (logo && /^https:\/\//i.test(logo)) return '<img class="head-to-head-logo" src="' + safe(logo) + '" alt="" loading="lazy">';
  const initials = team.abbreviation || String(name || team.displayName || 'FC').split(/\s+/).map(word => word[0]).join('').slice(0, 3);
  return '<span class="head-to-head-logo fallback">' + safe(initials) + '</span>';
}
function headToHeadLabel(event) {
  const league = event?.league || {};
  const seasonType = event?.seasonType || {};
  return league.shortName || league.name || seasonType.name || 'PARTIDO';
}
function renderHeadToHead(event) {
  const id = String(event.id || '');
  const entry = state.headToHead?.[id];
  const loading = state.headToHeadLoading?.[id];
  let content = '';
  if (loading && !entry) {
    content = '<div class="detail-note">Buscando los enfrentamientos directos más recientes…</div>';
  } else if (!entry?.matches?.length) {
    content = '<div class="detail-note">No encontramos enfrentamientos directos recientes en los calendarios disponibles.</div>';
  } else {
    content = '<div class="head-to-head-list">' + entry.matches.map(previous => {
      const { home, away } = getParticipants(previous);
      const homeName = home.team?.shortDisplayName || home.team?.displayName || home.team?.name || 'Local';
      const awayName = away.team?.shortDisplayName || away.team?.displayName || away.team?.name || 'Visitante';
      const homeScore = headToHeadScore(home);
      const awayScore = headToHeadScore(away);
      const selected = String(state.selectedMatchId) === String(previous.id) ? ' is-selected' : '';
      return '<button type="button" class="head-to-head-row' + selected + '" data-head-to-head-id="' + safe(previous.id) + '">'
        + '<span class="head-to-head-date">' + safe(headToHeadDate(previous)) + '</span>'
        + '<span class="head-to-head-match"><span class="head-to-head-team">' + headToHeadLogo(home, homeName) + '<b>' + safe(homeName) + '</b></span>'
        + '<strong>' + safe(homeScore) + ' <i>–</i> ' + safe(awayScore) + '</strong>'
        + '<span class="head-to-head-team away">' + headToHeadLogo(away, awayName) + '<b>' + safe(awayName) + '</b></span></span>'
        + '<span class="head-to-head-meta"><small>' + safe(headToHeadLabel(previous)) + '</small><em>VER DETALLE ↗</em></span>'
        + '</button>';
    }).join('') + '</div>';
  }
  return '<section class="detail-section head-to-head"><div class="detail-section-title"><h4>CARA A CARA</h4><span>ÚLTIMOS ' + (entry?.matches?.length || 0) + '</span></div>'
    + '<p class="head-to-head-caption">Enfrentamientos directos más recientes entre estos equipos</p>' + content + '</section>';
}
async function loadHeadToHead(event) {
  const id = String(event.id || '');
  if (!id || state.headToHead?.[id] || state.headToHeadLoading?.[id]) return;
  state.headToHeadLoading[id] = true;
  if (state.selectedMatchId === id) renderMatches();
  try {
    const { home, away } = getParticipants(event);
    const homeId = String(home.team?.id || home.id || '');
    const awayId = String(away.team?.id || away.id || '');
    if (!homeId || !awayId) throw new Error('El partido no tiene identificadores de equipos.');
    const league = LEAGUES.find(item => item.id === event._leagueId) || LEAGUES[0];
    const targetDate = event.date || getCompetition(event).date || new Date().toISOString();
    const targetYear = new Date(targetDate).getUTCFullYear();
    const years = [...new Set([targetYear, targetYear - 1, targetYear - 2])];
    const teamIds = [...new Set([homeId, awayId])];
    const requests = teamIds.flatMap(teamId => years.map(year => teamScheduleRequest(league, teamId, year)));
    const payloads = await Promise.all(requests);
    const cutoff = Date.parse(targetDate);
    const matches = new Map();
    payloads.filter(Boolean).forEach(payload => {
      (Array.isArray(payload.events) ? payload.events : []).forEach(previous => {
        const competitors = getCompetition(previous).competitors || [];
        const ids = competitors.map(item => String(item.team?.id || item.id || ''));
        const previousDate = Date.parse(previous.date || getCompetition(previous).date || '');
        if (!ids.includes(homeId) || !ids.includes(awayId) || !Number.isFinite(previousDate) || previousDate >= cutoff || matchState(previous) !== 'finished') return;
        const normalized = { ...previous, _leagueId: event._leagueId, _headToHead: true };
        matches.set(String(previous.id), normalized);
      });
    });
    const recent = [...matches.values()].sort((a, b) => Date.parse(b.date || '') - Date.parse(a.date || '')).slice(0, 6);
    state.headToHead[id] = { matches: recent, updatedAt: Date.now() };
    recent.forEach(previous => { state.headToHeadEvents[String(previous.id)] = previous; });
  } catch (error) {
    state.headToHead[id] = { matches: [], error: true, updatedAt: Date.now() };
    console.warn('No se pudo cargar el cara a cara.', error);
  } finally {
    delete state.headToHeadLoading[id];
    if (state.selectedMatchId === id) renderMatches();
  }
}

function teamScheduleRequest(league, teamId, year) {
  const key = league.id + ':' + teamId + ':' + year;
  if (state.schedulePromises?.[key]) return state.schedulePromises[key];
  const path = '/' + league.path + '/teams/' + encodeURIComponent(teamId) + '/schedule?season=' + year + '&region=ar&lang=es&limit=100';
  const request = fetchFromEspn(path).catch(() => null);
  state.schedulePromises[key] = request;
  return request;
}
function predictionScoreNumber(competitor) {
  const value = Number(headToHeadScore(competitor));
  return Number.isFinite(value) ? value : null;
}
function predictionSummary(rows) {
  const ordered = [...rows].sort((a, b) => Date.parse(b.date || '') - Date.parse(a.date || ''));
  const goalsFor = ordered.reduce((sum, item) => sum + item.goalsFor, 0);
  const goalsAgainst = ordered.reduce((sum, item) => sum + item.goalsAgainst, 0);
  const wins = ordered.filter(item => item.goalsFor > item.goalsAgainst).length;
  const draws = ordered.filter(item => item.goalsFor === item.goalsAgainst).length;
  const losses = ordered.filter(item => item.goalsFor < item.goalsAgainst).length;
  const form = ordered.slice().reverse().map(item => item.goalsFor > item.goalsAgainst ? 'G' : item.goalsFor === item.goalsAgainst ? 'E' : 'P').join('') || '—';
  return {
    matches: ordered.length,
    goalsFor,
    goalsAgainst,
    avgFor: ordered.length ? goalsFor / ordered.length : null,
    avgAgainst: ordered.length ? goalsAgainst / ordered.length : null,
    wins,
    draws,
    losses,
    form
  };
}
function predictionTeamData(payloads, teamId, targetDate, preferredSide) {
  const rows = [];
  payloads.filter(Boolean).forEach(payload => {
    (Array.isArray(payload.events) ? payload.events : []).forEach(previous => {
      const competition = getCompetition(previous);
      const competitors = competition.competitors || [];
      const team = competitors.find(item => String(item.team?.id || item.id || '') === String(teamId));
      const opponent = competitors.find(item => String(item.team?.id || item.id || '') !== String(teamId));
      const date = previous.date || competition.date;
      const timestamp = Date.parse(date || '');
      const goalsFor = predictionScoreNumber(team);
      const goalsAgainst = predictionScoreNumber(opponent);
      if (!team || !opponent || !Number.isFinite(timestamp) || timestamp >= Date.parse(targetDate) || matchState(previous) !== 'finished' || goalsFor === null || goalsAgainst === null) return;
      rows.push({ id: String(previous.id), date, side: team.homeAway || '', goalsFor, goalsAgainst });
    });
  });
  const unique = [...new Map(rows.map(item => [item.id, item])).values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const overall = predictionSummary(unique.slice(0, 8));
  const contextualRows = unique.filter(item => item.side === preferredSide).slice(0, 5);
  return { context: predictionSummary(contextualRows), overall, preferredSide };
}
function isNeutralVenue(event) {
  const competition = getCompetition(event);
  const venue = competition.venue || event.venue || {};
  const leagueId = String(event._leagueId || '');
  const competitionName = String(event.league?.name || competition.league?.name || competition.name || '');
  const values = [
    event.neutralSite, event.neutral, competition.neutralSite, competition.neutral,
    venue.neutralSite, venue.neutral, venue.type, venue.displayName, venue.fullName,
    competitionName
  ];
  const sourceMarksNeutral = values.some(value => value === true)
    || /\bneutral(?:\s+site|\s+venue)?\b|cancha\s+neutral/i.test(values.filter(Boolean).join(' '));
  // ESPN no siempre marca la sede de la Copa Argentina; sus cruces se disputan en sede neutral.
  const copaArgentinaNeutral = leagueId === 'arg.copa' || /copa\s+argentina/i.test(competitionName);
  return sourceMarksNeutral || copaArgentinaNeutral;
}
function predictionExpectedGoals(home, away, neutral = false) {
  const homeContext = neutral ? home.overall : (home.context.matches >= 2 ? home.context : home.overall);
  const awayContext = neutral ? away.overall : (away.context.matches >= 2 ? away.context : away.overall);
  const fallback = 1.2;
  const homeAttack = homeContext.avgFor ?? fallback;
  const homeDefense = homeContext.avgAgainst ?? fallback;
  const awayAttack = awayContext.avgFor ?? fallback;
  const awayDefense = awayContext.avgAgainst ?? fallback;
  const homeAdvantage = neutral ? 0 : 0.15;
  const homeExpected = homeAttack * 0.55 + awayDefense * 0.45 + homeAdvantage;
  const awayExpected = awayAttack * 0.55 + homeDefense * 0.45;
  const clamp = value => Math.max(0, Math.min(5, Math.round(value)));
  return { home: clamp(homeExpected), away: clamp(awayExpected), sample: Math.min(homeContext.matches, awayContext.matches), usesFallback: neutral || home.context.matches < 2 || away.context.matches < 2, neutral };
}
function renderPredictionMetric(summary) {
  return '<div class="prediction-team-stats"><span><b>' + safe(summary.form) + '</b><small>FORMA</small></span>'
    + '<span><b>' + safe(summary.goalsFor + ' / ' + summary.goalsAgainst) + '</b><small>GF / GC</small></span>'
    + '<span><b>' + safe(summary.matches ? summary.avgFor.toFixed(1) : '—') + '</b><small>GF/P</small></span>'
    + '<span><b>' + safe(summary.matches ? summary.avgAgainst.toFixed(1) : '—') + '</b><small>GC/P</small></span></div>';
}
function bookmakerOddsValue(value) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'object') return String(value);
  const keys = ['displayValue', 'moneyLine', 'moneyline', 'decimal', 'odds', 'price', 'value'];
  for (const key of keys) {
    if (value[key] !== undefined && value[key] !== null && value[key] !== '') return String(value[key]);
  }
  return '';
}
function bookmakerMarketList(event) {
  const competition = getCompetition(event);
  const sources = [
    competition.odds, event.odds,
    state.matchDetails?.odds,
    state.matchDetails?.header?.competitions?.[0]?.odds
  ];
  const markets = [];
  sources.forEach(source => {
    const items = Array.isArray(source) ? source : source ? [source] : [];
    items.forEach(item => {
      if (!item || typeof item !== 'object') return;
      const provider = item.provider?.displayName || item.provider?.name || item.providerName || item.bookmaker || item.name || 'Casa de apuestas';
      const homeRaw = item.homeTeamOdds || item.homeOdds || item.home || item.homeMoneyLine;
      const awayRaw = item.awayTeamOdds || item.awayOdds || item.away || item.awayMoneyLine;
      const drawRaw = item.drawOdds || item.tieOdds || item.draw || item.drawMoneyLine;
      let home = bookmakerOddsValue(homeRaw);
      let draw = bookmakerOddsValue(drawRaw);
      let away = bookmakerOddsValue(awayRaw);
      if (!home && !draw && !away && item.details) {
        const values = String(item.details).match(/[+-]?\d+(?:\.\d+)?/g) || [];
        if (values.length >= 3) [home, draw, away] = values;
      }
      const overUnder = bookmakerOddsValue(item.overUnder ?? item.total ?? item.totalPoints);
      if (!home && !draw && !away && !overUnder) return;
      const key = provider + '|' + home + '|' + draw + '|' + away + '|' + overUnder;
      if (markets.some(market => market.key === key)) return;
      markets.push({ key, provider, home, draw, away, overUnder });
    });
  });
  return markets.slice(0, 3);
}
function renderBookmakerOdds(event) {
  const markets = bookmakerMarketList(event);
  const { home, away } = getParticipants(event);
  const homeName = home.team?.shortDisplayName || home.team?.displayName || home.team?.name || 'Local';
  const awayName = away.team?.shortDisplayName || away.team?.displayName || away.team?.name || 'Visitante';
  if (!markets.length) {
    return '<section class="detail-section bookmaker-section"><div class="detail-section-title"><h4>PREDICCIONES DE LAS CASAS</h4><span>CUOTAS</span></div><div class="detail-note">Las casas de apuestas todavía no publicaron cuotas para este partido.</div></section>';
  }
  return '<section class="detail-section bookmaker-section"><div class="detail-section-title"><h4>PREDICCIONES DE LAS CASAS</h4><span>CUOTAS 1X2</span></div>'
    + markets.map(market => '<article class="bookmaker-card"><div class="bookmaker-card-head"><strong>' + safe(market.provider) + '</strong><span>1X2</span></div>'
      + '<div class="bookmaker-odds-grid"><div><small>1 · ' + safe(homeName) + '</small><b>' + safe(market.home || '—') + '</b></div>'
      + '<div><small>X · EMPATE</small><b>' + safe(market.draw || '—') + '</b></div>'
      + '<div><small>2 · ' + safe(awayName) + '</small><b>' + safe(market.away || '—') + '</b></div></div>'
      + (market.overUnder ? '<p class="bookmaker-total">Total de goles: <strong>' + safe(market.overUnder) + '</strong></p>' : '')
      + '</article>').join('')
    + '<p class="bookmaker-note">Cuotas informativas, sujetas a cambios de cada casa de apuestas.</p></section>';
}
function renderPrediction(event) {
  const id = String(event.id || '');
  const entry = state.predictions?.[id];
  const loading = state.predictionLoading?.[id];
  if (loading && !entry) return '<section class="detail-section prediction-section"><div class="detail-section-title"><h4>PREDICCIÓN DE RESULTADO</h4><span>ANALIZANDO</span></div><div class="detail-note">Comparando los últimos partidos como local y visitante…</div></section>';
  if (!entry?.prediction) return '<section class="detail-section prediction-section"><div class="detail-section-title"><h4>PREDICCIÓN DE RESULTADO</h4><span>ESTIMACIÓN</span></div><div class="detail-note">No hay suficientes resultados recientes para calcular una predicción.</div></section>';
  const { home, away } = getParticipants(event);
  const homeName = home.team?.shortDisplayName || home.team?.displayName || home.team?.name || 'Local';
  const awayName = away.team?.shortDisplayName || away.team?.displayName || away.team?.name || 'Visitante';
  const homeContext = entry.prediction.neutral ? entry.teams.home.overall : (entry.teams.home.context.matches >= 2 ? entry.teams.home.context : entry.teams.home.overall);
  const awayContext = entry.prediction.neutral ? entry.teams.away.overall : (entry.teams.away.context.matches >= 2 ? entry.teams.away.context : entry.teams.away.overall);
  const homeRole = entry.prediction.neutral ? 'GENERAL' : 'LOCAL';
  const awayRole = entry.prediction.neutral ? 'GENERAL' : 'VISITANTE';
  const note = entry.prediction.neutral
    ? 'Cancha neutral: se comparó la forma general de ambos equipos, sin ventaja de local.'
    : entry.prediction.usesFallback ? 'Se completó con la forma general porque faltan partidos suficientes en esa condición.' : 'Basada en los últimos partidos de local y visitante disponibles.';

  return '<section class="detail-section prediction-section"><div class="detail-section-title"><h4>PREDICCIÓN DE RESULTADO</h4><span>ESTIMACIÓN' + (entry.prediction.neutral ? ' · CANCHA NEUTRAL' : '') + '</span></div>'
    + '<div class="prediction-score"><span>' + safe(homeName) + '</span><strong>' + safe(entry.prediction.home + ' – ' + entry.prediction.away) + '</strong><span>' + safe(awayName) + '</span></div>'
    + '<div class="prediction-teams"><article><b>' + safe(homeName) + ' · ' + homeRole + '</b>' + renderPredictionMetric(homeContext) + '</article><article><b>' + safe(awayName) + ' · ' + awayRole + '</b>' + renderPredictionMetric(awayContext) + '</article></div>'
    + '<p class="prediction-note">' + safe(note + ' Muestra: ' + entry.prediction.sample + ' partidos comparables. No es un resultado confirmado.') + '</p></section>';
}
async function loadPrediction(event) {
  const id = String(event.id || '');
  if (!id || state.predictions?.[id] || state.predictionLoading?.[id]) return;
  state.predictionLoading[id] = true;
  if (state.selectedMatchId === id) renderMatches();
  try {
    const { home, away } = getParticipants(event);
    const homeId = String(home.team?.id || home.id || '');
    const awayId = String(away.team?.id || away.id || '');
    if (!homeId || !awayId) throw new Error('El partido no tiene identificadores de equipos.');
    const league = LEAGUES.find(item => item.id === event._leagueId) || LEAGUES[0];
    const targetDate = event.date || getCompetition(event).date || new Date().toISOString();
    const targetYear = new Date(targetDate).getUTCFullYear();
    const years = [...new Set([targetYear, targetYear - 1, targetYear - 2])];
    const payloads = await Promise.all([
      Promise.all(years.map(year => teamScheduleRequest(league, homeId, year))),
      Promise.all(years.map(year => teamScheduleRequest(league, awayId, year)))
    ]);
    const homeData = predictionTeamData(payloads[0], homeId, targetDate, 'home');
    const awayData = predictionTeamData(payloads[1], awayId, targetDate, 'away');
    if (!homeData.overall.matches && !awayData.overall.matches) throw new Error('Sin resultados recientes.');
    state.predictions[id] = { teams: { home: homeData, away: awayData }, prediction: predictionExpectedGoals(homeData, awayData, isNeutralVenue(event)), updatedAt: Date.now() };
  } catch (error) {
    state.predictions[id] = { prediction: null, error: true, updatedAt: Date.now() };
    console.warn('No se pudo calcular la predicción.', error);
  } finally {
    delete state.predictionLoading[id];
    if (state.selectedMatchId === id) renderMatches();
  }
}

function selectedEventRecord() {
  const id = String(state.selectedMatchId || '');
  return state.matches.find(item => String(item.id) === id) || state.headToHeadEvents?.[id] || null;
}

const WEATHER_FORECAST_BASE = 'https://api.open-meteo.com/v1/forecast';
const WEATHER_GEOCODING_BASE = 'https://geocoding-api.open-meteo.com/v1/search';

function weatherTargetParts(isoDate, timeZone = TIME_ZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date(isoDate || Date.now()));
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return { date: values.year + '-' + values.month + '-' + values.day, hour: values.hour };
}
function weatherLocationFromEvent(event) {
  const competition = getCompetition(event);
  const venue = competition.venue || event.venue || {};
  const address = venue.address || {};
  const coordinates = venue.coordinates || venue.location || {};
  const latitude = Number(coordinates.latitude ?? venue.latitude);
  const longitude = Number(coordinates.longitude ?? venue.longitude);
  const { home } = getParticipants(event);
  const city = address.city || address.cityName || venue.city || home.team?.location || '';
  const country = address.country || venue.country || '';
  return {
    city: String(city || '').trim(),
    country: String(country || '').trim(),
    latitude: Number.isFinite(latitude) ? latitude : null,
    longitude: Number.isFinite(longitude) ? longitude : null,
    venue: venue.fullName || venue.displayName || ''
  };
}
function weatherDescription(code, isDay = true) {
  const value = Number(code);
  if (!Number.isFinite(value)) return { icon: '🌤️', label: 'Clima disponible' };
  if (value === 0) return { icon: isDay ? '☀️' : '🌙', label: isDay ? 'Despejado' : 'Despejado' };
  if (value === 1) return { icon: isDay ? '🌤️' : '☁️', label: 'Mayormente despejado' };
  if (value === 2) return { icon: '⛅', label: 'Parcialmente nublado' };
  if (value === 3) return { icon: '☁️', label: 'Nublado' };
  if (value === 45 || value === 48) return { icon: '🌫️', label: 'Niebla' };
  if (value >= 51 && value <= 57) return { icon: '🌦️', label: 'Llovizna' };
  if (value >= 61 && value <= 67) return { icon: '🌧️', label: 'Lluvia' };
  if (value >= 71 && value <= 77) return { icon: '❄️', label: 'Nieve' };
  if (value >= 80 && value <= 82) return { icon: '🌦️', label: 'Chaparrones' };
  if (value >= 85 && value <= 86) return { icon: '🌨️', label: 'Chaparrones de nieve' };
  if (value >= 95) return { icon: '⛈️', label: 'Tormenta' };
  return { icon: '🌤️', label: 'Clima disponible' };
}
function weatherTargetHour(event, timeZone) {
  return weatherTargetParts(event.date || getCompetition(event).date || Date.now(), timeZone);
}
function weatherHourlyIndex(weather, event) {
  const hourly = weather?.hourly;
  if (!hourly?.time?.length) return -1;
  const timeZone = weather.timezone || TIME_ZONE;
  const target = weatherTargetHour(event, timeZone);
  let best = -1;
  let bestDistance = Infinity;
  hourly.time.forEach((value, index) => {
    const date = String(value).slice(0, 10);
    if (date !== target.date) return;
    const hour = Number(String(value).slice(11, 13));
    const distance = Math.abs(hour - Number(target.hour));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}
function weatherSnapshot(weather, event, location) {
  const phase = matchState(event);
  const useCurrent = phase !== 'upcoming';
  const index = useCurrent ? -1 : weatherHourlyIndex(weather, event);
  const temperature = index >= 0 ? weather.hourly?.temperature_2m?.[index] : weather.current?.temperature_2m;
  const code = index >= 0 ? weather.hourly?.weather_code?.[index] : weather.current?.weather_code;
  const precipitation = index >= 0 ? weather.hourly?.precipitation_probability?.[index] : null;
  const isDay = index >= 0 ? true : weather.current?.is_day !== 0;
  const condition = weatherDescription(code, isDay);
  if (!Number.isFinite(Number(temperature)) || code == null) return null;
  return {
    icon: condition.icon,
    label: condition.label,
    temperature: Math.round(Number(temperature)),
    precipitation: Number.isFinite(Number(precipitation)) ? Math.round(Number(precipitation)) : null,
    mode: useCurrent ? 'AHORA' : 'AL INICIO',
    city: location.city,
    venue: location.venue
  };
}
function renderWeatherCard(event) {
  const id = String(event.id || '');
  const entry = state.weather?.[id];
  if (entry?.snapshot) {
    const rain = entry.snapshot.precipitation != null && entry.snapshot.precipitation > 0
      ? ' · ' + entry.snapshot.precipitation + '% lluvia' : '';
    return '<div class="match-weather" title="' + safe(entry.snapshot.venue || entry.snapshot.city || 'Clima del partido') + '">'
      + '<span class="weather-icon" aria-hidden="true">' + entry.snapshot.icon + '</span>'
      + '<span class="weather-copy"><b>' + safe(entry.snapshot.temperature + '°C') + '</b><small>' + safe(entry.snapshot.mode + ' · ' + entry.snapshot.label + rain) + '</small></span></div>';
  }
  if (state.weatherLoading?.[id]) {
    return '<div class="match-weather is-loading" aria-live="polite"><span class="weather-icon" aria-hidden="true">🌡️</span><span class="weather-copy"><b>—°C</b><small>BUSCANDO CLIMA</small></span></div>';
  }
  return '<div class="match-weather is-empty"><span class="weather-icon" aria-hidden="true">🌤️</span><span class="weather-copy"><b>—°C</b><small>CLIMA NO DISPONIBLE</small></span></div>';
}
async function loadMatchWeather(event) {
  const id = String(event.id || '');
  if (!id || state.weather?.[id] || state.weatherLoading?.[id]) return;
  state.weatherLoading[id] = true;
  if (state.selectedMatchId === id) renderMatches();
  try {
    const location = weatherLocationFromEvent(event);
    let latitude = location.latitude, longitude = location.longitude, resolved = location;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      if (!location.city) throw new Error('El partido no tiene ciudad o estadio informado.');
      const query = location.country ? location.city + ', ' + location.country : location.city;
      const geocodeUrl = WEATHER_GEOCODING_BASE + '?name=' + encodeURIComponent(query) + '&count=1&language=es&format=json';
      const geocode = await fetchJson(geocodeUrl);
      const result = geocode?.results?.[0];
      if (!result) throw new Error('No se encontró la ubicación del partido.');
      latitude = Number(result.latitude);
      longitude = Number(result.longitude);
      resolved = { ...location, city: result.name || location.city, country: result.country || location.country };
    }
    const params = new URLSearchParams({
      latitude: String(latitude), longitude: String(longitude),
      current: 'temperature_2m,weather_code,is_day',
      hourly: 'temperature_2m,weather_code,precipitation_probability',
      forecast_days: '16', timezone: 'auto'
    });
    const weather = await fetchJson(WEATHER_FORECAST_BASE + '?' + params.toString());
    const snapshot = weatherSnapshot(weather, event, resolved);
    state.weather[id] = snapshot ? { snapshot, updatedAt: Date.now() } : { snapshot: null, updatedAt: Date.now() };
  } catch (error) {
    state.weather[id] = { snapshot: null, error: true, updatedAt: Date.now() };
    console.warn('No se pudo cargar el clima del partido.', error);
  } finally {
    delete state.weatherLoading[id];
    if (state.selectedMatchId === id) renderMatches();
  }
}
function renderFollowControls(event) {
  const id = String(event.id || '');
  const followed = state.followedMatchIds.has(id);
  return '<div class="match-tools"><button type="button" class="follow-match-button ' + (followed ? 'active' : '') + '" data-follow-match="' + safe(id) + '">' + (followed ? '★ SIGUIENDO' : '☆ SEGUIR PARTIDO') + '</button>'
    + '<button type="button" class="alerts-button ' + (state.alertsEnabled ? 'active' : '') + '" data-enable-alerts>' + (state.alertsEnabled ? 'AVISOS ACTIVOS' : 'ACTIVAR AVISOS') + '</button>' + renderWeatherCard(event) + '</div>'
    + '<p class="alert-limit-note">Avisos disponibles mientras la página esté abierta.</p>';
}
const state = { date: todayKey(), matches: [], feeds: [], tables: [], tableData: {}, activeStandings: 'arg.1', activeTable: 0, filter: 'all', season: null, scoresLoaded: false, selectedMatchId: null, matchDetails: null, matchDetailsLoading: false, matchDetailsError: false, matchDetailRequest: 0, teamProfile: null, teamProfileLoading: false, teamProfileTab: 'principal', teamProfileRequest: 0, playerProfile: null, playerProfileLoading: false, playerProfileRequest: 0, followedMatchIds: readFollowedMatches(), alertsEnabled: readLocalData(ALERTS_ENABLED_KEY, false), matchSnapshotsInitialized: false, detailSnapshots: {}, cardFetches: new Set(), finalDetailsLoadedFor: new Set(), weather: {}, weatherLoading: {}, headToHead: {}, headToHeadLoading: {}, headToHeadEvents: {}, predictions: {}, predictionLoading: {}, schedulePromises: {}, searchType: 'all', searchQuery: '', summaryModalUrl: '' };

function dateParts(key) {
  const [year, month, day] = key.split('-').map(Number);
  return { year, month, day };
}
function todayKey() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}
function shiftDate(key, days) {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
function espnDate(key) { return key.replaceAll('-', ''); }
function normalizedTeamName(value = '') {
  const key = String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const aliases = {
    atleticomg: 'atleticomineiro',
    estudiantes: 'estudiantesdelaplata',
    shakhtar: 'shakhtardonetsk',
    atleticodemadrid: 'atleticomadrid',
    bayernmunchen: 'bayernmunich',
    sportinglisbon: 'sportingcp',
    psg: 'parissaintgermain',
    paris: 'parissaintgermain',
    intermilan: 'inter',
    fcintermilan: 'inter',
    slovan: 'slovanbratislava'
  };
  return aliases[key] || key;
}
function eventTeamNames(competitor) {
  const team = competitor?.team || {};
  return [team.displayName, team.name, team.location, team.shortDisplayName, team.abbreviation]
    .filter(Boolean).map(normalizedTeamName);
}
function officialScheduleEvents(date, league) {
  const schedule = OFFICIAL_SCHEDULES[date]?.[league.id];
  if (!schedule || date < todayKey()) return [];
  const team = (name, side, abbreviation) => ({
    type: 'team',
    homeAway: side,
    team: { name, displayName: name, shortDisplayName: name, abbreviation }
  });
  return schedule.matches.map((fixture, index) => ({
    id: `official-schedule-${league.id}-${date}-${index + 1}`,
    name: `${fixture.home} vs ${fixture.away}`,
    date: fixture.kickoff,
    _leagueId: league.id,
    _officialSchedule: schedule.label,
    competitions: [{
      status: { type: { name: 'STATUS_SCHEDULED', state: 'pre', detail: fixture.kickoff ? 'Scheduled' : 'HORA A CONFIRMAR' } },
      competitors: [
        team(fixture.home, 'home', fixture.home.split(/\s+/).map(word => word[0]).join('').slice(0, 3)),
        team(fixture.away, 'away', fixture.away.split(/\s+/).map(word => word[0]).join('').slice(0, 3))
      ]
    }]
  }));
}
function mergeOfficialSchedule(date, league, events) {
  const officialEvents = officialScheduleEvents(date, league);
  if (!officialEvents.length) return events;
  const merged = [...events];
  for (const fixture of officialEvents) {
    const competitors = fixture.competitions[0].competitors;
    const expectedHome = normalizedTeamName(competitors[0].team.name);
    const expectedAway = normalizedTeamName(competitors[1].team.name);
    const exists = merged.some(event => {
      const { home, away } = getParticipants(event);
      const homeNames = eventTeamNames(home);
      const awayNames = eventTeamNames(away);
      return homeNames.includes(expectedHome) && awayNames.includes(expectedAway)
        || homeNames.includes(expectedAway) && awayNames.includes(expectedHome);
    });
    if (!exists) merged.push(fixture);
  }
  return merged;
}
function formatDate(key) {
  const { year, month, day } = dateParts(key);
  return new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}
function safe(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function setFeedStatus(message, kind = 'loading') {
  const status = document.querySelector('#feedStatus');
  status.textContent = message;
  status.dataset.state = kind;
}
function setLivePill(message, kind = '') {
  const pill = document.querySelector('.live-pill');
  pill.classList.toggle('is-error', kind === 'error');
  pill.classList.toggle('is-loading', kind === 'loading');
  pill.innerHTML = `<span class="live-dot"></span> ${safe(message)}`;
}
async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' });
  if (!response.ok) throw new Error(`Error ${response.status}`);
  return response.json();
}
async function fetchFromEspn(path, base = SCORE_BASE, fallback = SCORE_FALLBACK) {
  try { return await fetchJson(`${base}${path}`); }
  catch (firstError) {
    try { return await fetchJson(`${fallback}${path}`); }
    catch { throw firstError; }
  }
}
function getCompetition(event) { return event.competitions?.[0] || {}; }
function getParticipants(event) {
  const competitors = getCompetition(event).competitors || [];
  return {
    home: competitors.find(team => team.homeAway === 'home') || competitors[0] || {},
    away: competitors.find(team => team.homeAway === 'away') || competitors[1] || {}
  };
}
function matchState(event) {
  const status = getCompetition(event).status || event.status || {};
  const type = status.type || {};
  if (type.completed || type.state === 'post' || /final|full.time|finished/i.test(`${type.name || ''} ${type.detail || ''}`)) return 'finished';
  if (type.state === 'in' || /progress|in.play|half.time|live/i.test(`${type.name || ''} ${type.detail || ''}`)) return 'live';
  return 'upcoming';
}
function parseSoccerClock(value) {
  const text = String(value ?? '').trim().replace(/[’′]/g, "'");
  let match = text.match(/^(\d{1,3})(?:\s*\+\s*(\d{1,2}))?\s*'?$/);
  if (match) return { minute: Number(match[1]), added: match[2] === undefined ? null : Number(match[2]) };
  match = text.match(/^(\d{1,3}):(\d{2})$/);
  if (match) return { minute: Number(match[1]), added: null };
  return null;
}
function formatGoalMinute(value) {
  const clock = parseSoccerClock(value);
  if (clock) return String(clock.minute) + (clock.added === null ? '' : '+' + clock.added) + "'";
  const text = String(value ?? '').trim().replace(/[’′]/g, "'");
  const match = text.match(/(?:^|\s)(\d{1,3})(?:\s*\+\s*(\d{1,2}))?\s*(?:'|min(?:ute)?s?)(?:$|\s)/i);
  if (!match) return '';
  return String(Number(match[1])) + (match[2] === undefined ? '' : '+' + Number(match[2])) + "'";
}
function liveClockLabel(event) {
  const status = getCompetition(event).status || event.status || {};
  const type = status.type || {};
  const description = `${type.name || ''} ${type.detail || ''} ${type.shortDetail || ''}`;
  if (/half.?time|entretiempo|break|paused|suspend|delay|var review/i.test(description)) {
    return /half.?time|entretiempo/i.test(description) ? 'ENTRETIEMPO' : 'EN PAUSA';
  }
  const displayClock = String(status.displayClock || '').trim();
  const shortDetail = String(type.shortDetail || type.detail || '').trim();
  const displayParts = parseSoccerClock(displayClock);
  const shortParts = parseSoccerClock(shortDetail);
  const source = shortParts?.added !== null && shortParts?.added !== undefined
    ? shortDetail
    : displayParts ? displayClock
    : shortParts ? shortDetail
    : displayClock || shortDetail;
  const clock = parseSoccerClock(source);
  if (!clock) return source || 'EN JUEGO';
  const elapsed = Math.floor(Math.max(0, Date.now() - (event._clockSyncedAt || Date.now())) / 60_000);
  return clock.added === null
    ? `${clock.minute + elapsed}'`
    : `${clock.minute}+${clock.added + elapsed}'`;
}
function updateVisibleLiveClocks() {
  document.querySelectorAll('.match-row[data-state="live"][data-match-id]').forEach(row => {
    const event = state.matches.find(item => String(item.id) === row.dataset.matchId);
    const time = row.querySelector('.match-time');
    if (event && time) time.innerHTML = `<span class="live-dot"></span>${safe(liveClockLabel(event))}`;
  });
}
function localTime(isoDate) {
  if (!isoDate) return 'HORA A CONFIRMAR';
  return new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(isoDate));
}
function crest(team, side) {
  const info = team.team || {};
  const name = info.shortDisplayName || info.displayName || info.name || 'Equipo';
  const logo = info.logo;
  const initials = info.abbreviation || name.split(/\s+/).map(word => word[0]).join('').slice(0, 3);
  const logoMarkup = logo && /^https:\/\//i.test(logo)
    ? `<img class="team-logo" src="${safe(logo)}" alt="" loading="lazy" onerror="this.hidden=true">`
    : `<span class="team-logo fallback">${safe(initials)}</span>`;
  const nameMarkup = `<span class="team-name">${safe(name)}</span>`;
  return `<div class="team ${side}">${side === 'home' ? nameMarkup + logoMarkup : logoMarkup + nameMarkup}</div>`;
}
function goalsFor(event, teamId) {
  const details = getCompetition(event).details || [];
  return details.filter(detail => {
    const label = detail.type?.text || detail.type?.name || '';
    return (detail.scoringPlay || /goal/i.test(label)) && String(detail.team?.id || '') === String(teamId || '');
  }).map(detail => {
    const scorer = detail.athletesInvolved?.[0]?.displayName || detail.athletesInvolved?.[0]?.fullName || 'Autor no informado';
    const minute = formatGoalMinute(detail.clock?.displayValue || detail.displayValue || '');
    const extra = detail.ownGoal ? ' (EC)' : detail.penaltyKick ? ' (P)' : '';
    return `<span><b>${safe(minute)}</b>${safe(scorer + extra)}</span>`;
  });
}
function renderGoals(event, home, away, scoreTotal) {
  const homeGoals = goalsFor(event, home.id);
  const awayGoals = goalsFor(event, away.id);
  const noDetail = scoreTotal > 0 && !homeGoals.length && !awayGoals.length;
  const emptyText = noDetail ? '<span class="goal-empty">Detalle de goles no publicado</span>' : '';
  return `<div class="goals"><span>${homeGoals.join('') || emptyText}</span><span>${awayGoals.join('')}</span></div>`;
}
function asBoolean(value) {
  return value === true || value === 1 || /^(true|yes|starter|starting|titular)$/i.test(String(value || ''));
}
function extractMatchLineups(payload, event) {
  const { home, away } = getParticipants(event);
  const homeId = String(home.id || home.team?.id || '');
  const awayId = String(away.id || away.team?.id || '');
  const teams = new Map([
    [homeId, { team: home.team || home, players: [] }],
    [awayId, { team: away.team || away, players: [] }]
  ].filter(([id]) => id));
  if (!teams.size) return { home: [], away: [], confirmed: false };

  function addPlayer(record, teamId, assumedStarter) {
    const player = record.athlete || record.player || record.person || record;
    const starterValue = record.starter ?? record.isStarter ?? record.isStarting ?? record.starting ?? player.starter ?? player.isStarter ?? player.isStarting;
    if (!teamId || !teams.has(teamId) || !(assumedStarter || asBoolean(starterValue))) return;
    const name = player.displayName || player.fullName || player.name || record.displayName || record.fullName || record.name;
    if (!name) return;
    const side = teams.get(teamId);
    const id = String(player.id || record.id || `${name}|${record.jersey || player.jersey || ''}`);
    if (side.players.some(existing => existing.id === id)) return;
    const position = record.position?.abbreviation || record.position?.displayName || player.position?.abbreviation || player.position?.displayName || player.position?.name || '';
    const jersey = record.jersey || record.jerseyNumber || player.jersey || player.jerseyNumber || '';
    side.players.push({
      id, name, position, jersey,
      headshot: player.headshot || player.photo || '',
      displayHeight: player.displayHeight || player.height || '',
      age: player.age || '',
      dateOfBirth: player.dateOfBirth || player.birthDate || '',
      citizenship: player.citizenship || player.nationality || ''
    });
  }

  const playerKeys = new Set(['athletes', 'players', 'roster', 'entries', 'lineup', 'starters', 'statistics', 'competitors', 'home', 'away']);
  function walk(value, inheritedTeam = '', assumedStarter = false, key = '', depth = 0) {
    if (!value || typeof value !== 'object' || depth > 10) return;
    if (Array.isArray(value)) {
      value.forEach(item => walk(item, inheritedTeam, assumedStarter, key, depth + 1));
      return;
    }
    const candidateTeam = String(value.team?.id || value.competitor?.id || value.teamId || value.team?.uid || value.id || '');
    const teamId = teams.has(candidateTeam) ? candidateTeam
      : key.toLowerCase() === 'home' ? homeId
      : key.toLowerCase() === 'away' ? awayId
      : inheritedTeam;
    const recordLooksLikePlayer = value.athlete || value.player || value.person
      || ((value.displayName || value.fullName || value.name) && (value.starter !== undefined || value.isStarter !== undefined || value.isStarting !== undefined));
    if (recordLooksLikePlayer) addPlayer(value, teamId, assumedStarter);
    for (const [childKey, child] of Object.entries(value)) {
      const normalizedKey = childKey.toLowerCase();
      if (playerKeys.has(normalizedKey)) {
        const childAssumedStarter = assumedStarter || normalizedKey === 'starters' || normalizedKey === 'lineup';
        walk(child, teamId, childAssumedStarter, childKey, depth + 1);
      }
    }
  }

  const summaryCompetition = getCompetition(payload || {});
  const sources = [
    payload?.rosters, payload?.lineups, payload?.lineup,
    payload?.boxscore?.players, payload?.boxscore?.rosters,
    summaryCompetition.competitors, getCompetition(event).competitors
  ];
  for (const source of sources) walk(source);
  const homePlayers = teams.get(homeId)?.players || [];
  const awayPlayers = teams.get(awayId)?.players || [];
  return { home: homePlayers, away: awayPlayers, confirmed: homePlayers.length >= 11 && awayPlayers.length >= 11 };
}
function surnameOnly(value) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const withoutSuffix = text.replace(/\s*\([^)]*\)\s*$/, '').trim();
  const parts = withoutSuffix.split(' ').filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1].replace(/[.,;:!?]+$/, '') : withoutSuffix;
}
function collectSubstitutions(payload, event) {
  const items = [];
  const seen = new Set();
  const roots = [
    payload?.plays, payload?.keyEvents, payload?.commentary, payload?.events,
    getCompetition(payload || {}).details, getCompetition(event).details
  ];
  function visit(value, depth = 0) {
    if (!value || typeof value !== 'object' || depth > 9) return;
    if (Array.isArray(value)) {
      value.forEach(item => visit(item, depth + 1));
      return;
    }
    const type = typeof value.type === 'string' ? value.type : [value.type?.name, value.type?.text, value.type?.abbreviation].filter(Boolean).join(' ');
    const text = value.text || value.shortText || value.description || value.headline || value.detail || '';
    const matchText = type + ' ' + text + ' ' + (value.playType || value.eventType || '');
    if (/substitut|replac|cambio|sustituc|ingresa|entra|sale del campo|sale\s/i.test(matchText)) {
      const involved = (value.athletesInvolved || value.athletes || value.participants || [])
        .map(person => person.athlete || person)
        .map(person => surnameOnly(person.displayName || person.fullName || person.name)).filter(Boolean);
      const description = text && !/^substitution$|^cambio$/i.test(text) ? text
        : involved.length ? 'Cambio registrado: ' + involved.join(' · ')
        : 'Cambio registrado';
      const spanishChange = text.match(/(?:entra|ingresa)\s+(?:al\s+campo\s+)?(.+?)\s+sustituyendo\s+a\s+(.+?)(?:[.!?,;]|$)/i);
      const spanishExitFirst = text.match(/(?:sale|sale\s+del\s+campo|se\s+retira)\s+(.+?)(?:[.!?,;]|\s+y\s+)\s*(?:entra|ingresa)\s+(?:al\s+campo\s+)?(.+?)(?:[.!?,;]|$)/i);
      const englishChange = text.match(/(?:enters?|comes on)\s+(.+?)\s+(?:for|replacing)\s+(.+?)(?:[.!?,;]|$)/i);
      let incoming = '';
      let outgoing = '';
      if (spanishChange) {
        incoming = surnameOnly(spanishChange[1]);
        outgoing = surnameOnly(spanishChange[2]);
      } else if (spanishExitFirst) {
        outgoing = surnameOnly(spanishExitFirst[1]);
        incoming = surnameOnly(spanishExitFirst[2]);
      } else if (englishChange) {
        incoming = surnameOnly(englishChange[1]);
        outgoing = surnameOnly(englishChange[2]);
      }
      const minute = value.clock?.displayValue || value.time?.displayValue || value.minute?.displayValue || value.displayClock
        || (Number.isFinite(Number(value.minute)) ? String(value.minute) + "'" : '');
      const id = String(value.id || (minute + '|' + description));
      if (!seen.has(id)) {
        seen.add(id);
        items.push({ minute, description, incoming, outgoing });
      }
    }
    for (const child of Object.values(value)) visit(child, depth + 1);
  }
  roots.forEach(root => visit(root));
  return items;
}
function collectRosterPlayers(payload) {
  const players = [];
  const seen = new Set();
  const childKeys = ['athletes', 'items', 'players', 'roster', 'entries'];
  function positionName(value) {
    if (!value) return '';
    if (typeof value === 'string') return value;
    return value.displayName || value.name || value.abbreviation || value.shortName || '';
  }
  function visit(value, inheritedPosition = '', depth = 0) {
    if (!value || typeof value !== 'object' || depth > 10) return;
    if (Array.isArray(value)) {
      value.forEach(item => visit(item, inheritedPosition, depth + 1));
      return;
    }
    const position = positionName(value.position) || value.positionName || inheritedPosition;
    const hasChildren = childKeys.some(key => value[key] && typeof value[key] === 'object');
    const person = value.athlete || value.player || value.person || value;
    const name = person.displayName || person.fullName || person.name
      || [person.firstName, person.lastName].filter(Boolean).join(' ');
    const playerLike = Boolean(value.athlete || value.player || value.person || value.jersey
      || value.headshot || value.firstName || value.lastName || ((value.id || value.uid) && name && !hasChildren));
    if (name && playerLike && !hasChildren) {
      const id = String(person.id || person.uid || value.id || value.uid || name + '|' + (value.jersey || person.jersey || ''));
      if (!seen.has(id)) {
        seen.add(id);
        const playerPosition = positionName(person.position) || positionName(value.position) || value.positionName || inheritedPosition;
        const positionCode = person.position?.abbreviation || value.position?.abbreviation || value.positionCode || '';
        players.push({
          id,
          name,
          jersey: value.jersey || value.jerseyNumber || person.jersey || person.jerseyNumber || '',
          position: playerPosition,
          positionCode,
          headshot: person.headshot || value.headshot || '',
          height: person.displayHeight || person.height || '',
          age: person.age || '',
          dateOfBirth: person.dateOfBirth || person.birthDate || '',
          citizenship: person.citizenship || person.nationality || ''
        });
      }
    }
    for (const key of childKeys) {
      if (value[key] && typeof value[key] === 'object') visit(value[key], position, depth + 1);
    }
  }
  [payload?.athletes, payload?.roster, payload?.team?.athletes, payload?.team?.roster, payload?.items]
    .forEach(source => visit(source));
  return players;
}
function rosterPositionGroup(player) {
  const code = String(player.positionCode || '').trim().toUpperCase();
  const text = (String(player.position || '') + ' ' + code).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (['g', 'gk', 'goalkeeper'].includes(code) || /goalkeeper|keeper|arquero|portero/.test(text)) return 'ARQUEROS';
  if (['d', 'df', 'def'].includes(code) || /defender|defensa|centre.?back|center.?back|full.?back|lateral/.test(text) || ['cb', 'lb', 'rb', 'lwb', 'rwb'].includes(code.toLowerCase())) return 'DEFENSORES';
  if (['m', 'mf', 'mid'].includes(code) || /midfielder|mediocampista|volante|centrocampista/.test(text) || ['cm', 'dm', 'am', 'cdm', 'cam', 'rm', 'lm'].includes(code.toLowerCase())) return 'MEDIOCAMPISTAS';
  if (['f', 'fw', 'forward'].includes(code) || /forward|attacker|delantero|striker|winger/.test(text) || ['st', 'cf', 'lw', 'rw'].includes(code.toLowerCase())) return 'DELANTEROS';
  return player.position ? 'OTROS' : 'SIN POSICIÓN';
}
function groupRoster(players) {
  const order = ['ARQUEROS', 'DEFENSORES', 'MEDIOCAMPISTAS', 'DELANTEROS', 'OTROS', 'SIN POSICIÓN'];
  const groups = new Map(order.map(name => [name, []]));
  players.forEach(player => groups.get(rosterPositionGroup(player)).push(player));
  return order.map(name => ({
    name,
    players: groups.get(name).sort((a, b) => a.position.localeCompare(b.position, 'es') || a.name.localeCompare(b.name, 'es'))
  })).filter(group => group.players.length);
}
function profileTeamMatches(competitor, profile) {
  const team = competitor?.team || competitor || {};
  const id = String(team.id || competitor?.id || '');
  if (id && profile.teamId && id === String(profile.teamId)) return true;
  const profileNames = [
    profile.team?.displayName, profile.team?.name, profile.team?.location,
    profile.team?.shortDisplayName, profile.team?.abbreviation
  ].filter(Boolean).map(normalizedTeamName);
  return eventTeamNames(competitor).some(name => profileNames.includes(name));
}
function teamScheduleEvents(schedule, profile) {
  const events = schedule?.events || schedule?.schedule?.events || schedule?.team?.events || schedule?.items || [];
  if (!Array.isArray(events)) return [];
  return [...new Map(events
    .filter(event => {
      const date = event.date || getCompetition(event).date;
      const timestamp = Date.parse(date || '');
      if (!Number.isFinite(timestamp) || timestamp < Date.now() - 60_000 || matchState(event) !== 'upcoming') return false;
      return true;
    })
    .sort((a, b) => Date.parse(a.date || getCompetition(a).date) - Date.parse(b.date || getCompetition(b).date))
    .map(event => [String(event.id || event.date + event.name), event])).values()];
}
function shortFixtureDate(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'A CONFIRMAR';
  return new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, day: '2-digit', month: '2-digit' }).format(date);
}
function teamScheduleAllEvents(schedule) {
  const events = schedule?.events || schedule?.schedule?.events || schedule?.team?.events || schedule?.items || [];
  return Array.isArray(events) ? events : [];
}
function teamRecentForm(schedule, profile) {
  return teamScheduleAllEvents(schedule).filter(event => {
    if (matchState(event) !== 'finished') return false;
    const { home, away } = getParticipants(event);
    return profileTeamMatches(home, profile) || profileTeamMatches(away, profile);
  }).map(event => {
    const { home, away } = getParticipants(event), isHome = profileTeamMatches(home, profile);
    const own = Number(isHome ? home.score : away.score), rival = Number(isHome ? away.score : home.score);
    if (!Number.isFinite(own) || !Number.isFinite(rival)) return null;
    return { date: Date.parse(event.date || getCompetition(event).date || ''), result: own > rival ? 'G' : own < rival ? 'P' : 'E' };
  }).filter(Boolean).sort((a,b) => b.date-a.date).slice(0,5).reverse();
}
function renderTeamRecentForm(profile) {
  const form = teamRecentForm(profile.schedule, profile);
  return '<section class="team-form-guide"><h4>FORMA RECIENTE</h4><div>' + (form.length
    ? form.map(item => '<span class="form-result form-' + item.result.toLowerCase() + '" title="' + (item.result === 'G' ? 'Ganó' : item.result === 'E' ? 'Empató' : 'Perdió') + '">' + item.result + '</span>').join('')
    : '<span class="detail-note">Sin resultados recientes publicados.</span>') + '</div></section>';
}
function renderTeamUpcoming(profile) {
  if (state.teamProfileLoading && !profile.schedule) return '<div class="detail-note">Buscando los próximos partidos…</div>';
  if (profile.scheduleError && !profile.schedule) return '<div class="detail-note">No se pudo cargar el calendario de este equipo.</div>';
  const fixtures = teamScheduleEvents(profile.schedule, profile);
  if (!fixtures.length) return '<div class="detail-note">Todavía no hay próximos partidos publicados para este equipo.</div>';
  return '<div class="team-fixture-table"><div class="team-fixture-heading"><span>DÍA</span><span>L/V</span><span>VS EQUIPO</span><span>HORA</span></div>'
    + fixtures.map(event => {
      const { home, away } = getParticipants(event);
      const isHome = profileTeamMatches(home, profile);
      const opponent = isHome ? away : home;
      const opponentTeam = opponent.team || opponent;
      const opponentName = opponentTeam.shortDisplayName || opponentTeam.displayName || opponentTeam.name || 'Rival';
      const date = event.date || getCompetition(event).date;
      const logo = opponentTeam.logo && /^https:\/\//i.test(opponentTeam.logo)
        ? '<img src="' + safe(opponentTeam.logo) + '" alt="" loading="lazy">'
        : '<span class="fixture-crest">' + safe(opponentTeam.abbreviation || 'FC') + '</span>';
      return '<div class="team-fixture-row"><span>' + safe(shortFixtureDate(date)) + '</span><b class="fixture-venue">' + (isHome ? 'L' : 'V') + '</b><span class="fixture-opponent">' + logo + '<strong>' + safe(opponentName) + '</strong></span><time>' + safe(localTime(date)) + '</time></div>';
    }).join('') + '</div>';
}

function profileValue(value) {
  if (value == null) return '';
  if (typeof value === 'object') return value.displayName || value.fullName || value.name || value.label || value.abbreviation || value.shortName || value.value || '';
  return String(value);
}
function playerProfileButton(player, team, leagueId, label) {
  const id = String(player?.id || player?.athleteId || player?.uid || '');
  const name = player?.displayName || player?.fullName || player?.name || label || '';
  if (!name) return '';
  const teamName = profileValue(team?.displayName || team?.name || team?.shortDisplayName || team);
  const teamLogo = team?.logo || team?.logos?.[0]?.href || '';
  const headshot = player?.headshot?.href || player?.headshot || player?.photo?.href || player?.photo || '';
  const position = profileValue(player?.position?.displayName || player?.position?.name || player?.position?.abbreviation || player?.position || '');
  const birthDate = player?.dateOfBirth || player?.birthDate || player?.birthdate || '';
  const nationality = profileValue(player?.citizenship || player?.nationality || player?.country || player?.nationalityCountry || '');
  const height = player?.displayHeight || player?.height || '';
  const age = player?.age || '';
  return '<button type="button" class="player-profile-link" data-player-profile data-player-id="' + safe(id) + '" data-player-name="' + safe(name) + '" data-player-team-name="' + safe(teamName) + '" data-player-team-logo="' + safe(teamLogo) + '" data-player-league="' + safe(leagueId || 'arg.1') + '" data-player-headshot="' + safe(typeof headshot === 'string' ? headshot : '') + '" data-player-height="' + safe(height) + '" data-player-age="' + safe(age) + '" data-player-birth="' + safe(birthDate) + '" data-player-nationality="' + safe(nationality) + '" data-player-position="' + safe(position) + '">' + safe(label || name) + '</button>';
}
function unwrapPlayerProfile(value) {
  if (!value || typeof value !== 'object') return {};
  return value.athlete || value.player || value.data?.athlete || value.data?.player || value.data || value;
}
function playerProfileDate(player, fallback = '') {
  return player?.dateOfBirth || player?.birthDate || player?.birthdate || player?.birth?.date || fallback || '';
}
function formatPlayerBirthday(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}
function playerAgeAtDate(birthDate, fallbackAge) {
  if (birthDate) {
    const text = String(birthDate).slice(0, 10);
    const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
      const today = dateParts(todayKey());
      const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
      return String(today.year - year - (today.month < month || (today.month === month && today.day < day) ? 1 : 0));
    }
  }
  return fallbackAge != null && String(fallbackAge).trim() ? String(fallbackAge) : '—';
}
function playerHeightText(player, fallback = '') {
  const raw = player?.displayHeight || player?.height || fallback || '';
  if (typeof raw === 'string' && /cm|m\b|['"]/i.test(raw)) return raw;
  const number = Number(raw);
  if (!Number.isFinite(number) || number <= 0) return '—';
  if (number >= 140) return Math.round(number) + ' cm';
  if (number >= 55 && number <= 90) return Math.round(number * 2.54) + ' cm';
  return String(raw);
}
const PLAYER_PROFILE_STAT_ALIASES = {
  appearances: ['appearances','gamesPlayed','games','matches','apps'],
  starts: ['starts','gamesStarted'],
  minutes: ['minutes','minutesPlayed','mins'],
  goals: ['goals','totalGoals','goal'],
  assists: ['assists','goalAssists','assist'],
  shots: ['shots','totalShots','totalAttempts'],
  shotsOnTarget: ['shotsOnTarget','shotsOnGoal','sot'],
  expectedGoals: ['expectedGoals','xG'],
  expectedAssists: ['expectedAssists','xA'],
  keyPasses: ['keyPasses','shotAssists','chancesCreated','bigChancesCreated'],
  defensiveInterventions: ['defensiveInterventions'],
  offsides: ['offsides'],
  dribbles: ['successfulDribbles','dribblesCompleted','takeOnsWon'],
  tackles: ['tackles','effectiveTackles','successfulTackles'],
  interceptions: ['interceptions'],
  clearances: ['clearances','totalClearance'],
  recoveries: ['ballRecoveries','recoveries'],
  duelsWon: ['duelsWon','wonDuels','duelWon','effectiveDuels'],
  saves: ['saves','goalkeeperSaves'],
  penaltiesSaved: ['penaltiesSaved','penaltySaves'],
  goalsConceded: ['goalsConceded','goalsAgainst'],
  yellowCards: ['yellowCards','yellowCard','yc'],
  redCards: ['redCards','redCard','rc'],
  ownGoals: ['ownGoals','ownGoal'],
  fouls: ['foulsCommitted','fouls'],
  dispossessed: ['dispossessed','turnovers','possessionLost'],
  errors: ['errorsLeadingToGoal','errors','mistakes'],
  penaltiesMissed: ['penaltiesMissed','penaltyMissed'],
  penaltiesConceded: ['penaltiesConceded','penaltyConceded'],
  bigChancesMissed: ['bigChancesMissed','bigChanceMissed'],
  rating: ['rating','averageRating','avgRating','playerRating']
};
function playerProfileStatValue(stats, metric) {
  for (const alias of PLAYER_PROFILE_STAT_ALIASES[metric] || []) {
    const value = stats?.[ratingKey(alias)];
    if (value !== undefined && value !== null) return ratingNumber(value);
  }
  return undefined;
}
function playerProfileHasStats(stats) {
  return ['appearances','minutes','goals','assists','rating'].some(key => playerProfileStatValue(stats, key) !== undefined);
}
function playerProfileStatMap(source, inheritedKeys = []) {
  const output = {};
  const add = (label, value) => {
    const key = ratingKey(label);
    if (key && value !== undefined && value !== null && value !== '') output[key] = value;
  };
  const addStat = (item, index = 0, keys = inheritedKeys) => {
    if (item == null) { add(keys[index], item); return; }
    if (typeof item !== 'object') { add(keys[index], item); return; }
    const value = item.value ?? item.displayValue ?? item.display ?? item.stats;
    const labels = [item.name, item.abbreviation, item.displayName, item.label, keys[index]].filter(Boolean);
    labels.forEach(label => add(label, value));
  };
  if (!source || typeof source !== 'object') return output;
  const categories = source.splits?.categories || source.categories || source.statistics?.categories || source.stats?.categories || [];
  if (Array.isArray(categories)) categories.forEach(category => {
    const entries = category?.stats || category?.statistics || category?.values;
    if (Array.isArray(entries)) entries.forEach((item, index) => addStat(item, index, category.keys || category.labels || []));
    else if (entries && typeof entries === 'object') Object.entries(entries).forEach(([key, value]) => add(key, value?.value ?? value?.displayValue ?? value));
  });
  for (const collection of [source.statistics, source.stats, source.values]) {
    if (Array.isArray(collection)) collection.forEach((item, index) => addStat(item, index));
    else if (collection && typeof collection === 'object') Object.entries(collection).forEach(([key, value]) => {
      if (key === 'categories') return;
      add(key, value?.value ?? value?.displayValue ?? value);
    });
  }
  if (!Object.keys(output).length) Object.entries(source).forEach(([key, value]) => {
    if (value == null || typeof value !== 'object') add(key, value);
  });
  return output;
}
function profileSeasonName(value) {
  if (value && typeof value === 'object') {
    return profileSeasonName(value.year || value.displayName || value.name || value.abbreviation || value.id || value.startDate);
  }
  const text = String(value || '').trim();
  const match = text.match(/(?:19|20)\d{2}(?:\s*[\/-]\s*(?:\d{2}|(?:19|20)\d{2}))?/);
  return match ? match[0].replace(/\s+/g, '') : '';
}
function profileTeamName(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value.displayName || value.shortDisplayName || value.name || value.abbreviation || '';
}
function hasPlayerSeasonDescendant(value, depth = 0) {
  if (!value || typeof value !== 'object' || depth > 8) return false;
  if (Array.isArray(value)) return value.some(item => hasPlayerSeasonDescendant(item, depth + 1));
  for (const [key, child] of Object.entries(value)) {
    if (/^season(?:Year)?$/i.test(key) && profileSeasonName(child)) return true;
    if (/^(?:19|20)\d{2}(?:[\/-]\d{2,4})?$/.test(key)) return true;
    if (hasPlayerSeasonDescendant(child, depth + 1)) return true;
  }
  return false;
}
function collectPlayerSeasonStats(source, fallbackTeam = '') {
  const seasons = new Map();
  if (!source || typeof source !== 'object') return [];
  const fallbackYear = dateParts(todayKey()).year;
  const hasExplicitSeasons = hasPlayerSeasonDescendant(source);
  function walk(value, inheritedSeason = '', inheritedTeam = '', key = '', depth = 0) {
    if (!value || typeof value !== 'object' || depth > 10) return;
    const directSeason = profileSeasonName(value.season || value.seasonYear || value.year || value.seasonName)
      || (/^(?:19|20)\d{2}(?:[\/-]\d{2,4})?$/.test(key) ? profileSeasonName(key) : '');
    const season = directSeason || inheritedSeason || (!hasExplicitSeasons && depth === 0 ? String(fallbackYear) : '');
    const team = profileTeamName(value.team || value.club || value.teamName || value.clubName) || inheritedTeam;
    if (season) {
      const stats = playerProfileStatMap(value, value.keys || value.labels || value.statKeys || []);
      if (playerProfileHasStats(stats)) {
        const currentYear = String(fallbackYear);
        const teamName = team || (season.includes(currentYear) ? fallbackTeam : '') || 'Equipo no informado';
        const id = season + '|' + teamName.toLowerCase();
        if (!seasons.has(id)) seasons.set(id, { season, team: teamName, stats: {} });
        const row = seasons.get(id);
        Object.entries(stats).forEach(([stat, amount]) => {
          if (row.stats[stat] === undefined) row.stats[stat] = amount;
        });
      }
    }
    for (const [childKey, child] of Object.entries(value)) {
      if (child && typeof child === 'object') walk(child, season, team, childKey, depth + 1);
    }
  }
  walk(source, '', '', '', 0);
  return [...seasons.values()];
}
function playerProfileMatchRating(stats, position) {
  const provided = playerProfileStatValue(stats, 'rating');
  if (provided !== undefined && provided >= 0 && provided <= 10) return provided;
  const metric = key => playerProfileStatValue(stats, key) || 0;
  const cap = (key, maximum) => Math.min(Math.max(metric(key), 0), maximum);
  let rating = 6;
  rating += cap('goals', 4) * 1.20 + cap('assists', 4) * .75 + cap('shotsOnTarget', 6) * .10 + cap('shots', 8) * .04;
  rating += cap('expectedGoals', 2) * .20 + cap('expectedAssists', 1.5) * .20 + cap('keyPasses', 6) * .10;
  rating += cap('defensiveInterventions', 8) * .05 + cap('offsides', 3) * -.05;
  rating += cap('dribbles', 6) * .07 + cap('tackles', 7) * .07 + cap('interceptions', 7) * .07;
  rating += cap('clearances', 8) * .04 + cap('recoveries', 12) * .025 + cap('duelsWon', 12) * .025;
  rating += cap('saves', 8) * .16 + cap('penaltiesSaved', 2) * .70;
  rating += cap('yellowCards', 2) * -.40 + cap('redCards', 2) * -1.80 + cap('ownGoals', 2) * -1.80;
  rating += cap('fouls', 8) * -.025 + cap('dispossessed', 8) * -.05 + cap('errors', 3) * -.80;
  rating += cap('penaltiesMissed', 2) * -.70 + cap('penaltiesConceded', 2) * -.45 + cap('bigChancesMissed', 4) * -.20;
  if (/goalkeeper|arquero|portero|\bgk\b|\bpor\b/i.test(String(position || ''))) rating += cap('goalsConceded', 6) * -.20;
  return Math.round(Math.max(0, Math.min(10, rating)) * 100) / 100;
}
function collectPlayerGameLog(payload, fallbackTeam = '', position = '') {
  const rows = new Map();
  function walk(value, inheritedKeys = [], depth = 0) {
    if (!value || typeof value !== 'object' || depth > 11) return;
    if (Array.isArray(value)) {
      value.forEach(item => walk(item, inheritedKeys, depth + 1));
      return;
    }
    const keys = value.keys || value.labels || value.statKeys || inheritedKeys;
    const event = value.event && typeof value.event === 'object' ? value.event : {};
    const date = value.date || value.gameDate || value.eventDate || event.date || value.competition?.date || '';
    const hasGameIdentity = Boolean(value.event || value.eventId || value.gameId || value.opponent || value.opponentDisplayName || value.competition);
    const stats = playerStatsFromRecord(value, keys);
    const normalizedStats = {};
    Object.entries(stats).forEach(([key, amount]) => {
      const numeric = ratingNumber(amount);
      if (numeric !== undefined) normalizedStats[ratingKey(key)] = numeric;
    });
    const hasPerformance = playerProfileHasStats(normalizedStats);
    if (date && hasGameIdentity && hasPerformance) {
      const season = profileSeasonName(value.season || event.season) || String(date).slice(0, 4);
      const team = profileTeamName(value.team || event.team) || (String(date).slice(0, 4) === String(dateParts(todayKey()).year) ? fallbackTeam : '') || 'Equipo no informado';
      const id = season + '|' + team.toLowerCase();
      if (!rows.has(id)) rows.set(id, { season, team, stats: {}, ratings: [], matches: 0 });
      const row = rows.get(id);
      row.matches += 1;
      Object.entries(normalizedStats).forEach(([key, amount]) => {
        row.stats[key] = (row.stats[key] || 0) + amount;
      });
      row.ratings.push({ value: playerProfileMatchRating(normalizedStats, position), estimated: playerProfileStatValue(normalizedStats, 'rating') === undefined });
    }
    for (const [childKey, child] of Object.entries(value)) {
      if (child && typeof child === 'object') walk(child, keys, depth + 1);
    }
  }
  walk(payload);
  return [...rows.values()];
}
function averagePlayerSeasonRating(stats, appearances, position) {
  const supplied = playerProfileStatValue(stats, 'rating');
  if (supplied !== undefined && supplied >= 0 && supplied <= 10) return { value: supplied, estimated: false };
  if (!appearances || appearances <= 0) return { value: null, estimated: false };
  const meaningful = ['goals','assists','shots','shotsOnTarget','expectedGoals','expectedAssists','keyPasses','defensiveInterventions','offsides','dribbles','tackles','interceptions','clearances','recoveries','duelsWon','saves','penaltiesSaved','goalsConceded','yellowCards','redCards','ownGoals','fouls','dispossessed','errors','penaltiesMissed','penaltiesConceded','bigChancesMissed'];
  if (!meaningful.some(key => (playerProfileStatValue(stats, key) || 0) !== 0)) return { value: null, estimated: false };
  const perGame = {};
  Object.keys(PLAYER_PROFILE_STAT_ALIASES).forEach(key => {
    const total = playerProfileStatValue(stats, key);
    if (total !== undefined) perGame[ratingKey(PLAYER_PROFILE_STAT_ALIASES[key][0])] = total / appearances;
  });
  return { value: playerProfileMatchRating(perGame, position), estimated: true };
}
function collectPlayerCareerRows(profile) {
  const fallbackTeam = profile.teamName || '';
  const fallbackPosition = profile.player?.position || '';
  const seasonRows = [
    ...(profile.seasonData || []).map(item => ({
      season: String(item.season || ''), team: item.team || 'Equipo no informado', teamLogo: item.teamLogo || '',
      stats: playerProfileStatMap(item.stats || {})
    })),
    ...collectPlayerSeasonStats(profile.stats, fallbackTeam),
    ...collectPlayerSeasonStats(profile.bio, fallbackTeam)
  ];
  const merged = new Map();
  seasonRows.forEach(row => {
    const key = row.season + '|' + row.team.toLowerCase();
    const existing = merged.get(key) || { ...row, stats: {} };
    Object.entries(row.stats).forEach(([name, value]) => {
      if (existing.stats[name] === undefined) existing.stats[name] = value;
    });
    existing.teamLogo = existing.teamLogo || row.teamLogo || '';
    merged.set(key, existing);
  });
  const gameRows = collectPlayerGameLog(profile.gamelog, fallbackTeam, fallbackPosition);
  gameRows.forEach(game => {
    const sameSeason = [...merged.values()].find(row => row.season === game.season
      && (row.team.toLowerCase() === game.team.toLowerCase() || row.team === 'Equipo no informado' || game.team === 'Equipo no informado'));
    const row = sameSeason || { season: game.season, team: game.team, stats: {} };
    Object.entries(game.stats).forEach(([name, value]) => {
      if (sameSeason) row.stats[name] = value;
      else if (row.stats[name] === undefined) row.stats[name] = value;
    });
    row.matchRatings = game.ratings;
    row.matchesFromLog = game.matches;
    if (!sameSeason) merged.set(game.season + '|' + game.team.toLowerCase(), row);
  });
  return [...merged.values()].map(row => {
    const appearances = playerProfileStatValue(row.stats, 'appearances') ?? row.matchesFromLog ?? 0;
    const officialRating = averagePlayerSeasonRating(row.stats, appearances, fallbackPosition);
    const logAverage = row.matchRatings?.length
      ? row.matchRatings.reduce((sum, item) => sum + item.value, 0) / row.matchRatings.length
      : null;
    const rating = logAverage == null ? officialRating : { value: logAverage, estimated: row.matchRatings.some(item => item.estimated) };
    const team = row.team === 'Equipo no informado' && row.season.includes(String(dateParts(todayKey()).year)) ? fallbackTeam || row.team : row.team;
    return {
      ...row,
      team,
      appearances,
      goals: playerProfileStatValue(row.stats, 'goals'),
      assists: playerProfileStatValue(row.stats, 'assists'),
      minutes: playerProfileStatValue(row.stats, 'minutes'),
      rating
    };
  }).sort((a, b) => b.season.localeCompare(a.season, 'es') || a.team.localeCompare(b.team, 'es'));
}
function renderPlayerProfile(event) {
  const profile = state.playerProfile || {};
  const athlete = unwrapPlayerProfile(profile.bio || {});
  const player = profile.player || {};
  const currentTeam = athlete.team && typeof athlete.team === 'object' ? athlete.team : {};
  const club = profileValue(currentTeam.displayName || currentTeam.name || currentTeam.shortDisplayName) || profile.teamName || 'Club no informado';
  const clubLogo = currentTeam.logo || currentTeam.logos?.[0]?.href || profile.teamLogo || '';
  const name = athlete.displayName || athlete.fullName || athlete.name || player.name || profile.playerName || 'Jugador';
  const position = profileValue(athlete.position || player.position || profile.position || '');
  const headshotValue = athlete.headshot?.href || athlete.headshot || athlete.photo?.href || athlete.photo || profile.headshot || '';
  const headshot = typeof headshotValue === 'string' && /^https:\/\//i.test(headshotValue) ? headshotValue : '';
  const initials = name.trim().split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase() || '⚽';
  const birthDate = playerProfileDate(athlete, profile.birthDate);
  const age = playerAgeAtDate(birthDate, athlete.age || profile.age);
  const nationality = profileValue(athlete.citizenship || athlete.nationality || athlete.country || athlete.nationalityCountry || profile.nationality) || '—';
  const height = playerHeightText(athlete, profile.height);
  const avatar = '<span class="player-profile-avatar-fallback">' + safe(initials) + '</span>'
    + (headshot ? '<img class="player-profile-photo" src="' + safe(headshot) + '" alt="' + safe(name) + '" loading="lazy">' : '');
  const rows = collectPlayerCareerRows({ ...profile, player: { ...player, position } });
  const career = rows.length
    ? '<div class="player-career-table"><div class="player-career-head"><span>TEMPORADA</span><span>EQUIPO</span><span>PJ</span><span>G</span><span>A</span><span>NOTA</span></div>'
      + rows.map(row => '<div class="player-career-row"><strong>' + safe(row.season) + '</strong><span class="player-career-club">' + safe(row.team || '—') + '</span><span>' + safe(row.appearances || '—') + '</span><span>' + safe(row.goals ?? '—') + '</span><span>' + safe(row.assists ?? '—') + '</span><b title="' + safe(row.rating?.estimated ? 'Promedio estimado con estadísticas disponibles' : 'Calificación promedio publicada') + '">' + (row.rating?.value == null ? '—' : (row.rating.estimated ? '≈' : '') + row.rating.value.toFixed(1)) + '</b></div>').join('') + '</div>'
      + '<p class="player-career-note">PJ: partidos · G: goles · A: asistencias · ≈ promedio estimado según las estadísticas publicadas.</p>'
    : '<div class="detail-note">' + (state.playerProfileLoading ? 'Buscando la trayectoria y las estadísticas del jugador…' : 'La fuente todavía no publicó estadísticas históricas para este jugador.') + '</div>';
  const loadingStatus = state.playerProfileLoading ? 'ACTUALIZANDO DATOS…' : profile.refreshError ? 'DATOS PARCIALES' : 'PERFIL DEL JUGADOR';
  return '<aside class="match-details player-profile-panel" aria-label="Ficha del jugador">'
    + '<div class="team-profile-actions"><button type="button" class="team-profile-back" data-back-player>← ' + (state.teamProfile ? 'VOLVER AL PLANTEL' : 'VOLVER AL PARTIDO') + '</button><button type="button" class="detail-close" data-close-match-details aria-label="Cerrar ficha">×</button></div>'
    + '<header class="player-profile-hero"><div class="player-profile-avatar">' + avatar + '</div><div class="player-profile-title"><span>' + safe(loadingStatus) + '</span><h3>' + safe(name) + '</h3><div class="player-profile-club">' + (clubLogo ? '<img src="' + safe(clubLogo) + '" alt="" loading="lazy">' : '') + '<small>' + safe(club) + (position ? ' · ' + safe(position) : '') + '</small></div></div></header>'
    + '<div class="player-profile-facts"><div><strong>' + safe(height) + '</strong><span>ALTURA</span></div><div><strong>' + safe(age) + ' años</strong><span>' + safe(formatPlayerBirthday(birthDate)) + '</span></div><div><strong>' + safe(nationality) + '</strong><span>PAÍS</span></div></div>'
    + '<section class="detail-section player-career"><div class="detail-section-title"><h4>TRAYECTORIA PROFESIONAL</h4><span>' + rows.length + ' TEMPORADAS</span></div>' + career + '</section>'
    + '</aside>';
}
function openPlayerProfile(event, button) {
  const player = {
    id: button.dataset.playerId || '',
    name: button.dataset.playerName || 'Jugador',
    position: button.dataset.playerPosition || '',
    headshot: button.dataset.playerHeadshot || '',
    height: button.dataset.playerHeight || '',
    age: button.dataset.playerAge || '',
    dateOfBirth: button.dataset.playerBirth || '',
    nationality: button.dataset.playerNationality || ''
  };
  const playerId = String(player.id);
  const request = ++state.playerProfileRequest;
  state.playerProfile = {
    matchId: String(event.id),
    playerId,
    player,
    playerName: player.name,
    teamName: button.dataset.playerTeamName || '',
    teamLogo: button.dataset.playerTeamLogo || '',
    leagueId: button.dataset.playerLeague || event._leagueId || 'arg.1',
    position: player.position,
    headshot: player.headshot,
    height: player.height,
    age: player.age,
    birthDate: player.dateOfBirth,
    nationality: player.nationality,
    bio: null,
    stats: null,
    gamelog: null,
    refreshError: false
  };
  state.playerProfileLoading = /^\d+$/.test(playerId);
  renderMatches();
  if (state.playerProfileLoading) loadPlayerProfile(event, playerId, request);
}

function normalizeEspnReference(reference) {
  const raw = typeof reference === 'string' ? reference : reference?.$ref;
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol === 'http:') url.protocol = 'https:';
    if (url.hostname === 'sports.core.api.espn.pvt') url.hostname = 'sports.core.api.espn.com';
    return url.href;
  } catch {
    return String(raw).replace(/^http:/i, 'https:').replace('sports.core.api.espn.pvt', 'sports.core.api.espn.com');
  }
}
async function fetchEspnReference(reference) {
  const url = normalizeEspnReference(reference);
  return url ? fetchJson(url) : null;
}
async function loadPlayerSeasonHistory(athlete, playerId, league, currentStats) {
  const seasonsUrl = normalizeEspnReference(athlete?.seasons);
  if (!seasonsUrl) return [];
  let seasonList;
  try { seasonList = await fetchJson(seasonsUrl); } catch { return []; }
  const items = seasonList?.items || seasonList?.seasons?.items || [];
  const years = [...new Set(items.map(item => profileSeasonName(item?.$ref || item?.year || item?.name || item))
    .filter(year => /^\d{4}$/.test(year)))].sort((a, b) => Number(b) - Number(a));
  const latestYear = profileSeasonName(athlete?.statistics?.$ref || athlete?.$ref);
  if (latestYear && !years.includes(latestYear)) years.unshift(latestYear);
  if (!years.length) return [];
  const coreBase = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues/' + encodeURIComponent(league.id);
  const seasons = await Promise.all(years.map(async year => {
    const isCurrent = year === latestYear || (!latestYear && year === String(dateParts(todayKey()).year));
    const seasonProfile = isCurrent ? athlete : await fetchJson(coreBase + '/seasons/' + encodeURIComponent(year) + '/athletes/' + encodeURIComponent(playerId) + '?lang=es&region=ar').catch(() => null);
    if (!seasonProfile) return null;
    const statisticsReference = seasonProfile.statistics || (isCurrent ? athlete.statistics : null);
    const teamReference = seasonProfile.team || (isCurrent ? athlete.team : null);
    const teamPromise = fetchEspnReference(teamReference).catch(() => null);
    const statsPromise = isCurrent && currentStats
      ? Promise.resolve(currentStats)
      : fetchEspnReference(statisticsReference).catch(() => null);
    let [team, stats] = await Promise.all([teamPromise, statsPromise]);
    let eventLog = null;
    if (!stats && seasonProfile.eventLog) {
      eventLog = await fetchEspnReference(seasonProfile.eventLog).catch(() => null);
    }
    const grouped = new Map();
    if (!stats && eventLog) {
      const log = eventLog.events || eventLog;
      const pageCount = Math.min(Number(log.pageCount) || 1, 8);
      const allItems = [...(log.items || [])];
      if (pageCount > 1) {
        const pages = await Promise.all(Array.from({ length: pageCount - 1 }, (_, index) => {
          const pageUrl = new URL(normalizeEspnReference(seasonProfile.eventLog));
          pageUrl.searchParams.set('page', String(index + 2));
          return fetchJson(pageUrl.href).catch(() => null);
        }));
        pages.forEach(page => allItems.push(...(page?.events?.items || page?.items || [])));
      }
      const seen = new Set();
      for (const item of allItems) {
        if (!item?.played) continue;
        const id = item.statistics?.$ref || item.event?.$ref || String(item.teamId || '');
        if (seen.has(id)) continue;
        seen.add(id);
        const teamId = String(item.teamId || '');
        if (!grouped.has(teamId)) grouped.set(teamId, { appearances: 0, team: null });
        grouped.get(teamId).appearances += 1;
      }
      const teamRefs = eventLog.teams || {};
      await Promise.all([...grouped.entries()].map(async ([teamId, row]) => {
        const reference = teamRefs[teamId]?.team || teamRefs[teamId] || null;
        if (reference) row.team = await fetchEspnReference(reference).catch(() => null);
      }));
    }
    const rows = [];
    const seasonTeam = profileTeamName(team) || (isCurrent ? profileTeamName(athlete.team) : '') || '';
    if (stats || team) {
      rows.push({
        season: year,
        team: seasonTeam,
        teamLogo: team?.logo || team?.logos?.[0]?.href || '',
        stats: stats || null
      });
    }
    for (const [, row] of grouped) {
      const rowTeam = profileTeamName(row.team) || '';
      const existing = rows.find(item => item.team && rowTeam && item.team.toLowerCase() === rowTeam.toLowerCase());
      if (existing) {
        if (!existing.stats) existing.stats = { appearances: row.appearances };
        continue;
      }
      rows.push({
        season: year,
        team: rowTeam || seasonTeam,
        teamLogo: row.team?.logo || row.team?.logos?.[0]?.href || '',
        stats: { appearances: row.appearances }
      });
    }
    return rows;
  }));
  return seasons.flat().filter(Boolean);
}

async function loadPlayerProfile(event, playerId, request) {
  const leagueId = state.playerProfile?.leagueId || event._leagueId || 'arg.1';
  const league = LEAGUES.find(item => item.id === leagueId) || LEAGUES[0];
  const encodedId = encodeURIComponent(playerId);
  const sitePath = '/' + league.path + '/athletes/' + encodedId + '?region=ar&lang=es';
  const coreBase = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues/' + encodeURIComponent(league.id);
  const bioRequest = fetchJson(coreBase + '/athletes/' + encodedId + '?region=ar&lang=es')
    .catch(() => fetchFromEspn(sitePath));
  const bioResult = await Promise.allSettled([bioRequest]);
  if (request !== state.playerProfileRequest || state.playerProfile?.playerId !== String(playerId)
      || state.playerProfile?.matchId !== String(event.id)) return;
  const previous = state.playerProfile;
  const bioFailed = bioResult[0].status !== 'fulfilled';
  const bio = bioFailed ? null : bioResult[0].value;
  const athlete = unwrapPlayerProfile(bio);
  const statisticsReference = normalizeEspnReference(athlete.statistics);
  let stats = statisticsReference ? await fetchJson(statisticsReference).catch(() => null) : null;
  if (request !== state.playerProfileRequest || state.playerProfile?.playerId !== String(playerId)
      || state.playerProfile?.matchId !== String(event.id)) return;
  state.playerProfile = {
    ...previous,
    bio: bio || { ...previous.player },
    stats,
    seasonData: [],
    gamelog: null,
    refreshError: bioFailed || !stats,
    updatedAt: Date.now()
  };
  renderMatches();
  const seasonData = await loadPlayerSeasonHistory(athlete, playerId, league, stats);
  if (request !== state.playerProfileRequest || state.playerProfile?.playerId !== String(playerId)
      || state.playerProfile?.matchId !== String(event.id)) return;
  state.playerProfile = {
    ...state.playerProfile,
    seasonData,
    refreshError: bioFailed || (!stats && !seasonData.length),
    updatedAt: Date.now()
  };
  state.playerProfileLoading = false;
  renderMatches();
}

function renderTeamRoster(profile) {
  if (state.teamProfileLoading && !profile.roster) return '<div class="detail-note">Cargando el plantel completo…</div>';
  if (profile.rosterError && !profile.roster) return '<div class="detail-note">No se pudo cargar el plantel de este equipo.</div>';
  const players = collectRosterPlayers(profile.roster);
  if (!players.length) return '<div class="detail-note">ESPN todavía no publicó jugadores para este equipo.</div>';
  const groups = groupRoster(players);
  return '<div class="team-roster-summary"><strong>' + players.length + '</strong> JUGADORES · PLANTEL COMPLETO</div>'
    + groups.map(group => '<section class="roster-position-group"><h4>' + safe(group.name) + '<span>' + group.players.length + '</span></h4><ul>'
      + group.players.map(player => '<li><b>' + safe(player.jersey || '·') + '</b><span>' + playerProfileButton(player, profile.team, profile.leagueId, player.name) + '<small>' + safe(player.position || 'Posición no informada') + '</small></span></li>').join('')
      + '</ul></section>').join('');
}
function teamProfileStatus(profile) {
  const updated = profile.updatedAt
    ? new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(profile.updatedAt))
    : '';
  if (state.teamProfileLoading) return updated ? 'ACTUALIZANDO · ÚLTIMO DATO ' + updated : 'CARGANDO FICHA…';
  if (profile.refreshError) return updated ? 'ACTUALIZACIÓN PARCIAL · ÚLTIMO DATO ' + updated : 'SIN CONEXIÓN';
  return updated ? 'ACTUALIZADO ' + updated : 'DATOS NO DISPONIBLES';
}
function renderTeamProfile() {
  const profile = state.teamProfile;
  const team = profile?.team || {};
  const league = LEAGUES.find(item => item.id === profile?.leagueId) || LEAGUES[0];
  const teamName = team.displayName || team.name || team.shortDisplayName || 'Equipo';
  const logo = team.logo || team.logos?.[0]?.href;
  const initials = team.abbreviation || teamName.split(/\s+/).map(word => word[0]).join('').slice(0, 3);
  const crest = logo && /^https:\/\//i.test(logo)
    ? '<img class="team-profile-logo" src="' + safe(logo) + '" alt="" loading="lazy">'
    : '<span class="team-profile-logo-fallback">' + safe(initials) + '</span>';
  const playersTab = state.teamProfileTab === 'players';
  const content = playersTab ? renderTeamRoster(profile) : renderTeamUpcoming(profile);
  return '<aside class="match-details team-profile-panel" aria-label="Ficha de equipo">'
    + '<div class="team-profile-actions"><button type="button" class="team-profile-back" data-back-match>← VOLVER AL PARTIDO</button><button type="button" class="detail-close" data-close-match-details aria-label="Cerrar ficha">×</button></div>'
    + '<div class="team-profile-identity">' + crest + '<div><small>FICHA DEL EQUIPO · ' + safe(league.name) + '</small><h3>' + safe(teamName) + '</h3><span class="team-profile-updated">' + safe(teamProfileStatus(profile)) + '</span></div></div>'
    + '<div class="team-profile-tabs" role="tablist" aria-label="Secciones del equipo">'
    + '<button type="button" class="team-profile-tab ' + (playersTab ? '' : 'active') + '" data-team-tab="principal" role="tab" aria-selected="' + (!playersTab) + '">PRINCIPAL</button>'
    + '<button type="button" class="team-profile-tab ' + (playersTab ? 'active' : '') + '" data-team-tab="players" role="tab" aria-selected="' + playersTab + '">JUGADORES</button></div>'
    + '<div class="team-profile-content">'
    + (playersTab ? '<div class="team-profile-section-title"><h4>JUGADORES</h4><span>TODAS LAS POSICIONES</span></div>' : '<div class="team-profile-section-title"><h4>PRÓXIMOS PARTIDOS</h4><span>LOCAL / VISITANTE</span></div>')
    + (!playersTab ? renderTeamRecentForm(profile) : '') + content + '</div></aside>';
}
function teamProfileButton(competitor, side, title) {
  const teamId = competitor?.team?.id || competitor?.id;
  if (!teamId) return safe(title);
  return '<button type="button" class="team-profile-link" data-team-profile="' + side + '" aria-label="Ver ficha de ' + safe(title) + '">' + safe(title) + '</button>';
}
function renderLineupSide(title, players, side, competitor, leagueId) {
  const team = competitor?.team || competitor || { displayName: title };
  return '<div class="lineup-side"><h5>' + teamProfileButton(competitor, side, title) + '</h5><ol>' + players.map(player => '<li><b>' + safe(player.jersey || '·') + '</b><span title="' + safe(player.name) + '">' + playerProfileButton(player, team, leagueId, player.name) + '<small>' + safe(player.position) + '</small></span></li>').join('') + '</ol></div>';
}
function ratingKey(value) {
  if (value && typeof value === 'object') value = value.name || value.abbreviation || value.displayName || value.label || '';
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}
function ratingNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const match = String(value ?? '').match(/-?\d+(?:[.,]\d+)?/);
  return match ? Number(match[0].replace(',', '.')) : undefined;
}
function playerStatsFromRecord(record, inheritedKeys = []) {
  const stats = {};
  const keys = record.keys || record.labels || record.statKeys || inheritedKeys;
  const raw = record.stats ?? record.values;
  if (Array.isArray(raw)) raw.forEach((value, index) => {
    if (value && typeof value === 'object') {
      const key = ratingKey(value.name || value.abbreviation || value.displayName || value.label || keys[index]);
      if (key) stats[key] = value.value ?? value.displayValue ?? value.display ?? value.stats;
      return;
    }
    const key = ratingKey(keys[index]);
    if (key) stats[key] = value;
  });
  else if (raw && typeof raw === 'object') Object.entries(raw).forEach(([key, value]) => { stats[ratingKey(key)] = value; });
  const individual = record.statistics;
  if (Array.isArray(individual)) individual.forEach(item => {
    if (!item || typeof item !== 'object') return;
    const key = ratingKey(item.name || item.abbreviation || item.displayName || item.label);
    if (key) stats[key] = item.displayValue ?? item.value ?? item.display ?? item.stats;
  });
  else if (individual && typeof individual === 'object') Object.entries(individual).forEach(([key, value]) => { stats[ratingKey(key)] = value?.displayValue ?? value?.value ?? value; });
  return stats;
}
function matchPlayerRatings(summary, event) {
  const { home, away } = getParticipants(event);
  const homeId = String(home.team?.id || home.id || ''), awayId = String(away.team?.id || away.id || '');
  const teams = new Map([[homeId, []], [awayId, []]].filter(([id]) => id));
  const entries = new Map();
  function upsert(player, teamId, stats = {}) {
    if (!player || !teams.has(teamId)) return;
    const name = player.displayName || player.fullName || player.name || player.shortName;
    if (!name) return;
    const id = String(player.id || player.athleteId || player.uid || name.toLowerCase());
    const key = teamId + '|' + id;
    let entry = entries.get(key);
    if (!entry) {
      entry = {
        id, name,
        surname: player.lastName || player.surname || '',
        position: player.position?.abbreviation || player.position?.displayName || player.position?.name || player.position || '',
        jersey: player.jersey || player.jerseyNumber || player.uniform || '',
        headshot: player.headshot || player.photo || '',
        displayHeight: player.displayHeight || player.height || '',
        age: player.age || '',
        dateOfBirth: player.dateOfBirth || player.birthDate || '',
        citizenship: player.citizenship || player.nationality || '',
        stats: {}, starter: false, goalkeeper: false
      };
      entries.set(key, entry);
      teams.get(teamId).push(entry);
    }
    Object.assign(entry.stats, stats);
    if (player.lastName || player.surname) entry.surname = player.lastName || player.surname;
    entry.headshot = entry.headshot || player.headshot || player.photo || '';
    entry.displayHeight = entry.displayHeight || player.displayHeight || player.height || '';
    entry.age = entry.age || player.age || '';
    entry.dateOfBirth = entry.dateOfBirth || player.dateOfBirth || player.birthDate || '';
    entry.citizenship = entry.citizenship || player.citizenship || player.nationality || '';
    const positionText = [player.position?.name, player.position?.displayName, player.position?.abbreviation || player.position].filter(Boolean).join(' ').toLowerCase();
    if (/goalkeeper|arquero|portero|\bgk\b|\bpor\b/.test(positionText)) entry.goalkeeper = true;
    if (player.starter || player.isStarter || player.isStarting) entry.starter = true;
  }
  const starters = extractMatchLineups(summary, event);
  starters.home.forEach(player => {
    const id = homeId + '|' + String(player.id || player.name.toLowerCase());
    upsert({ ...player, starter: true }, homeId, {});
    entries.get(id) && (entries.get(id).starter = true);
  });
  starters.away.forEach(player => {
    const id = awayId + '|' + String(player.id || player.name.toLowerCase());
    upsert({ ...player, starter: true }, awayId, {});
    entries.get(id) && (entries.get(id).starter = true);
  });
  const teamIds = new Set([homeId, awayId].filter(Boolean));
  const containers = [summary?.boxscore?.players, summary?.boxscore?.playerStats, summary?.players, summary?.rosters, summary?.leaders];
  function walk(value, inheritedTeam = '', inheritedKeys = [], key = '', depth = 0) {
    if (!value || typeof value !== 'object' || depth > 12) return;
    if (Array.isArray(value)) {
      value.forEach(item => walk(item, inheritedTeam, inheritedKeys, key, depth + 1));
      return;
    }
    const candidate = String(value.team?.id || value.competitor?.id || value.teamId || value.team?.uid || '');
    const teamId = teamIds.has(candidate) ? candidate : key.toLowerCase() === 'home' ? homeId : key.toLowerCase() === 'away' ? awayId : inheritedTeam;
    const keys = value.keys || value.labels || value.statKeys || inheritedKeys;
    const athlete = value.athlete || value.player || value.person;
    if (athlete && teamId) upsert({ ...athlete, position: value.position || athlete.position, jersey: value.jersey || athlete.jersey, starter: value.starter ?? athlete.starter }, teamId, playerStatsFromRecord(value, keys));
    const childKeys = new Set(['statistics','athletes','players','entries','groups','stats','items','leaders','competitors','home','away','roster']);
    for (const [childKey, child] of Object.entries(value)) {
      if (childKeys.has(childKey.toLowerCase()) && !(athlete && childKey.toLowerCase() === 'stats'))
        walk(child, teamId, keys, childKey, depth + 1);
    }
  }
  containers.forEach(source => walk(source));
  const phase = matchState(event);
  const aliases = {
    minutes: ['minutes','minutesPlayed','playedMinutes','mins'],
    appearances: ['appearances'],
    subIns: ['subIns','substitutionsEntered'],
    goals: ['totalGoals','goals','goal'],
    assists: ['goalAssists','assists','assist','ast'],
    shotsOnTarget: ['shotsOnTarget','shotsOnGoal','sot'],
    totalShots: ['totalShots','shots','totalAttempts'],
    expectedGoals: ['expectedGoals','xG'],
    expectedAssists: ['expectedAssists','xA'],
    accuratePasses: ['accuratePasses','passesCompleted'],
    keyPasses: ['shotAssists','keyPasses','chancesCreated','bigChanceCreated','bigChancesCreated'],
    dribbles: ['successfulDribbles','dribblesCompleted','takeOnsWon'],
    tackles: ['effectiveTackles','successfulTackles','tackles','totalTackles'],
    interceptions: ['interceptions','defensiveInterventions'],
    defensiveInterventions: ['defensiveInterventions'],
    clearances: ['effectiveClearance','totalClearance','clearances'],
    recoveries: ['ballRecoveries','recoveries'],
    duelsWon: ['duelsWon','wonDuels','duelWon','effectiveDuels'],
    offsides: ['offsides'],
    saves: ['saves','goalkeeperSaves'],
    penaltiesSaved: ['penaltiesSaved','penaltySaves'],
    goalsConceded: ['goalsConceded','goalsAgainst'],
    shotsFaced: ['shotsFaced','goalkeeperShotsFaced'],
    yellowCards: ['yellowCards','yellowCard','yc'],
    redCards: ['redCards','redCard','rc'],
    ownGoals: ['ownGoals','ownGoal'],
    fouls: ['foulsCommitted','fouls'],
    dispossessed: ['dispossessed','turnovers','possessionLost'],
    errors: ['errorsLeadingToGoal','errors','mistakes'],
    penaltiesMissed: ['penaltiesMissed','penaltyMissed'],
    penaltiesConceded: ['penaltiesConceded','penaltyConceded'],
    bigChancesMissed: ['bigChancesMissed','bigChanceMissed']
  };
  const statNumber = (stats, names) => {
    for (const name of names) {
      const key = ratingKey(name);
      if (stats[key] !== undefined) return ratingNumber(stats[key]) ?? 0;
    }
    return undefined;
  };
  const number = (entry, key) => statNumber(entry.stats, aliases[key]);
  for (const players of teams.values()) players.forEach(player => {
    player.metrics = Object.fromEntries(Object.keys(aliases).map(key => [key, number(player, key)]).filter(([,value]) => value !== undefined));
    const pos = String(player.position || '').toLowerCase();
    player.goalkeeper = player.goalkeeper || /keeper|goal|arquero|portero|\bgk\b|\bpor\b/.test(pos) || player.metrics.saves !== undefined;
    const played = player.starter || (player.metrics.appearances || 0) > 0 || (player.metrics.subIns || 0) > 0
      || (player.metrics.minutes || 0) > 0
      || Object.entries(player.metrics).some(([key,value]) => !['minutes','appearances','subIns'].includes(key) && value > 0);
    player.played = played;
    let rating = 6, changes = [];
    const add = (label, value) => { if (value) { rating += value; changes.push((value > 0 ? '+' : '') + value.toFixed(2) + ' ' + label); } };
    const cap = (key, max) => Math.min(Math.max(player.metrics[key] || 0, 0), max);
    add('goles', cap('goals', 4) * 1.20);
    add('asistencias', cap('assists', 4) * 0.75);
    add('remates al arco', cap('shotsOnTarget', 6) * 0.10);
    add('remates', cap('totalShots', 8) * 0.04);
    add('goles esperados', Math.min(Math.max(player.metrics.expectedGoals || 0, 0), 2) * 0.20);
    add('asistencias esperadas', Math.min(Math.max(player.metrics.expectedAssists || 0, 0), 1.5) * 0.20);
    add('pases precisos', cap('accuratePasses', 80) * 0.005);
    add('pases clave', cap('keyPasses', 6) * 0.10);
    add('intervenciones defensivas', cap('defensiveInterventions', 8) * 0.05);
    add('fuera de juego', cap('offsides', 3) * -0.05);
    add('regates', cap('dribbles', 6) * 0.07);
    add('entradas', cap('tackles', 7) * 0.07);
    add('intercepciones', cap('interceptions', 7) * 0.07);
    add('despejes', cap('clearances', 8) * 0.04);
    add('recuperaciones', cap('recoveries', 12) * 0.025);
    add('duelos ganados', cap('duelsWon', 12) * 0.025);
    add('atajadas', cap('saves', 8) * 0.16);
    add('penal atajado', cap('penaltiesSaved', 2) * 0.70);
    add('tarjeta amarilla', cap('yellowCards', 2) * -0.40);
    add('tarjeta roja', cap('redCards', 2) * -1.80);
    add('gol en contra', cap('ownGoals', 2) * -1.80);
    add('faltas', cap('fouls', 8) * -0.025);
    add('pérdidas', cap('dispossessed', 8) * -0.05);
    add('error grave', cap('errors', 3) * -0.80);
    add('penal fallado', cap('penaltiesMissed', 2) * -0.70);
    add('penal cometido', cap('penaltiesConceded', 2) * -0.45);
    add('ocasión clara fallada', cap('bigChancesMissed', 4) * -0.20);
    if (player.goalkeeper) add('goles recibidos', cap('goalsConceded', 6) * -0.20);
    const pair = getParticipants(event);
    const teamScore = String(player.id) && teams.get(homeId)?.includes(player) ? Number(pair.home.score) : Number(pair.away.score);
    if (phase === 'finished' && teamScore === 0 && player.played && ((player.metrics.minutes || 0) >= 45 || (player.metrics.appearances || 0) > 0)) {
      add('arco en cero', player.goalkeeper ? 0.25 : /def|back|defensor|central|lateral/.test(pos) ? 0.15 : 0);
    }
    player.rating = Math.round(Math.max(0, Math.min(10, rating)) * 100) / 100;
    player.changes = changes;
    player.hasStats = Object.keys(player.metrics).some(key => player.metrics[key] !== 0);
  });
  for (const players of teams.values()) players.sort((a,b) => Number(b.starter)-Number(a.starter) || Number(b.metrics.minutes || 0)-Number(a.metrics.minutes || 0) || a.name.localeCompare(b.name, 'es'));
  return { home: teams.get(homeId) || [], away: teams.get(awayId) || [], confirmed: starters.confirmed, hasStats: [...entries.values()].some(player => player.hasStats) };
}
function ratingSurname(player) {
  if (player.surname) return String(player.surname).trim();
  const parts = String(player.name || '').trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : (parts[0] || '');
}
function renderPlayerRatingSide(team, players, leagueId) {
  const rated = players.filter(player => player.played);
  if (!rated.length) return '<div class="detail-note">Todavía no hay jugadores publicados.</div>';
  const teamName = profileValue(team?.shortDisplayName || team?.displayName || team?.name || team);
  return '<section class="rating-team"><h5>' + safe(teamName) + '</h5><ol class="player-rating-list">'
    + rated.map(player => {
      const delta = player.rating - 6;
      const deltaText = delta === 0 ? '6,00 inicial' : (delta > 0 ? '+' : '') + delta.toFixed(2).replace('.', ',');
      const title = player.changes.length ? player.changes.join(' · ') : 'Sin acciones individuales publicadas · nota base 6,00';
      const position = player.position ? '<small>' + safe(player.position) + '</small>' : '';
      const link = playerProfileButton(player, team, leagueId, ratingSurname(player));
      return '<li title="' + safe(title) + '"><span class="rating-player"><b>' + safe(player.jersey || '·') + '</b><strong>' + link + position + '</strong></span><span class="rating-change ' + (delta > 0 ? 'up' : delta < 0 ? 'down' : '') + '">' + safe(deltaText) + '</span><b class="rating-score">' + player.rating.toFixed(1) + '</b></li>';
    }).join('') + '</ol></section>';
}
function renderPlayerRatings(event) {
  const ratings = matchPlayerRatings(state.matchDetails, event);
  const phase = matchState(event);
  const { home, away } = getParticipants(event);
  const label = phase === 'finished' ? 'NOTA FINAL' : phase === 'live' ? 'EN VIVO · ESTIMADA' : 'BASE · 6,00';
  const content = ratings.home.some(player => player.played) || ratings.away.some(player => player.played)
    ? '<div class="rating-sides">' + renderPlayerRatingSide(home.team || home, ratings.home, event._leagueId)
      + renderPlayerRatingSide(away.team || away, ratings.away, event._leagueId) + '</div>'
    : '<div class="detail-note">' + (phase === 'upcoming' ? 'Las notas comienzan en 6,00 cuando se confirmen las alineaciones.' : 'ESPN todavía no publicó los datos individuales de este partido.') + '</div>';
  return '<section class="detail-section player-ratings"><div class="detail-section-title"><h4>CALIFICACIONES</h4><span class="' + (phase === 'finished' ? 'confirmed' : '') + '">' + label + '</span></div>'
    + content + '<details class="rating-method"><summary>CRITERIOS Y ESCALA</summary><p>Base 6,00 · límite 0,00–10,00. Suma por goles, asistencias, remates al arco, pases clave, regates, entradas, intercepciones, despejes, recuperaciones, duelos ganados y atajadas. Resta por tarjetas, goles en contra, faltas, pérdidas, errores y penales fallados o cometidos. Se actualiza con las estadísticas que ESPN publique.</p></details></section>';
}

function matchOfficial(event) {
  const competition = getCompetition(event);
  const sources = [
    competition.officials, event.officials,
    state.matchDetails?.officials,
    state.matchDetails?.header?.competitions?.[0]?.officials
  ];
  for (const source of sources) {
    if (Array.isArray(source) && source.length) return source[0];
  }
  return null;
}
function officialCardMetric(official, aliases) {
  if (!official || typeof official !== 'object') return '';
  const wanted = aliases.map(value => String(value).toLowerCase().replace(/[^a-z0-9]/g, ''));
  let result = '';
  const walk = (value, depth = 0) => {
    if (!value || result || depth > 6) return;
    if (Array.isArray(value)) {
      value.forEach(item => walk(item, depth + 1));
      return;
    }
    if (typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      const normalized = String(key).toLowerCase().replace(/[^a-z0-9]/g, '');
      if (wanted.some(alias => normalized === alias || normalized.includes(alias))) {
        const candidate = child && typeof child === 'object'
          ? child.displayValue ?? child.value ?? child.average ?? child.avg ?? child.display
          : child;
        if (candidate !== undefined && candidate !== null && candidate !== '') {
          result = String(candidate);
          return;
        }
      }
      walk(child, depth + 1);
      if (result) return;
    }
  };
  walk(official);
  return result;
}
function matchBroadcast(event) {
  const competition = getCompetition(event);
  const sources = [
    competition.broadcasts, competition.broadcast, competition.networks,
    event.broadcasts, event.broadcast, event.networks,
    competition.geoBroadcasts, event.geoBroadcasts
  ];
  const labels = [];
  const add = value => {
    const label = String(value ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (label && !labels.some(item => item.toLowerCase() === label.toLowerCase())) labels.push(label);
  };
  const visit = (value, depth = 0) => {
    if (!value || depth > 4 || labels.length >= 3) return;
    if (typeof value === 'string' || typeof value === 'number') {
      add(value);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(item => visit(item, depth + 1));
      return;
    }
    if (typeof value !== 'object') return;
    const preferredKeys = ['names', 'displayName', 'name', 'shortName', 'network', 'station', 'provider', 'media', 'channel', 'feed', 'title'];
    for (const key of preferredKeys) {
      const child = value[key];
      if (Array.isArray(child)) child.forEach(item => visit(item, depth + 1));
      else if (child && typeof child === 'object') visit(child, depth + 1);
      else if (child !== undefined && child !== null) add(child);
    }
  };
  sources.forEach(source => visit(source));
  if (labels.length) return labels.join(' · ');
  const fallbackByLeague = {
    'arg.1': 'ESPN Premium / TNT Sports Premium',
    'arg.copa': 'TyC Sports',
    'eng.1': 'ESPN / Disney+',
    'eng.league_cup': 'ESPN / Disney+',
    'esp.1': 'ESPN / Disney+',
    'esp.copa_del_rey': 'ESPN / Disney+',
    'ita.1': 'ESPN / Disney+',
    'ita.coppa_italia': 'ESPN / Disney+',
    'usa.1': 'Apple TV · MLS Season Pass',
    'bra.1': 'ESPN / Disney+',
    'bra.copa_do_brazil': 'Paramount+',
    'uefa.champions': 'ESPN / Disney+',
    'uefa.europa': 'ESPN / Disney+',
    'uefa.europa.conf': 'ESPN / Disney+',
    'conmebol.libertadores': 'ESPN / Disney+',
    'conmebol.sudamericana': 'ESPN / Disney+'
  };
  return fallbackByLeague[event._leagueId] || 'Ninguno';
}
function matchInfoData(event) {
  const competition = getCompetition(event);
  const dateValue = event.date || competition.date || event.startDate;
  let dateLabel = 'Fecha a confirmar';
  let timeLabel = 'Hora a confirmar';
  if (dateValue) {
    try {
      const date = new Date(dateValue);
      dateLabel = new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
      timeLabel = new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
    } catch { /* La fuente puede entregar una fecha incompleta. */ }
  }
  const league = event.league?.name || competition.league?.name || competition.league?.shortName || LEAGUES.find(item => item.id === event._leagueId)?.name || 'Competencia a confirmar';
  const round = competition.round?.displayName || competition.round?.name || competition.type?.text || competition.week?.text || event.week?.text || '';
  const venue = competition.venue || event.venue || {};
  const address = venue.address || {};
  const venueName = venue.fullName || venue.displayName || venue.name || 'Sede a confirmar';
  const venuePlace = [address.city, address.state, address.country].filter(Boolean).join(', ') || venue.location || 'Ubicación a confirmar';
  const broadcast = matchBroadcast(event);
  return { dateLabel, timeLabel, competition: round ? league + ', ' + round : league, broadcast, venueName, venuePlace };
}
function renderMatchInfo(event) {
  const info = matchInfoData(event);
  return '<section class="detail-section match-info-card"><div class="match-info-grid">'
    + '<div class="match-info-item match-info-date"><span class="match-info-icon">▣</span><div><small>FECHA Y HORA</small><strong>' + safe(info.dateLabel + ' · ' + info.timeLabel) + '</strong></div></div>'
    + '<div class="match-info-item"><span class="match-info-icon">◈</span><div><small>COMPETENCIA</small><strong>' + safe(info.competition) + '</strong></div></div>'
    + '<div class="match-info-item"><span class="match-info-icon">▶</span><div><small>DÓNDE VERLO</small><strong>' + safe(info.broadcast) + '</strong></div></div>'
    + '</div><div class="match-venue"><div><small>SEDE</small><strong>' + safe(info.venueName) + '</strong><span>' + safe(info.venuePlace) + '</span></div></div></section>';
}

function renderMatchDetails(event) {
  if (state.playerProfile && state.playerProfile.matchId === String(event.id)) return renderPlayerProfile(event);
  if (state.teamProfile && state.teamProfile.matchId === String(event.id)) return renderTeamProfile();
  const { home, away } = getParticipants(event);
  const homeName = home.team?.shortDisplayName || home.team?.displayName || home.team?.name || 'Local';
  const awayName = away.team?.shortDisplayName || away.team?.displayName || away.team?.name || 'Visitante';
  const phase = matchState(event);
  if (!state.weather?.[String(event.id)] && !state.weatherLoading?.[String(event.id)]) loadMatchWeather(event);
  if (!state.headToHead?.[String(event.id)] && !state.headToHeadLoading?.[String(event.id)]) loadHeadToHead(event);
  const statusLabel = phase === 'live' ? 'EN JUEGO' : phase === 'finished' ? 'FINAL' : 'PRÓXIMO';
  const homeLink = teamProfileButton(home, 'home', homeName);
  const awayLink = teamProfileButton(away, 'away', awayName);
  return '<aside class="match-details" aria-label="Detalle del partido">'
    + '<div class="detail-heading"><div><span>DETALLE DEL PARTIDO · ' + statusLabel + '</span><h3>' + homeLink + ' <b>vs</b> ' + awayLink + '</h3></div><button type="button" class="detail-close" data-close-match-details aria-label="Cerrar detalle">×</button></div>'
    + renderFollowControls(event) + renderMatchInfo(event) + renderAdvancedStats(event) + renderMatchSummary(event)
    + renderBookmakerOdds(event)
    + renderHeadToHead(event)
    + renderPlayerRatings(event)

    + '</aside>';
}

function renderMatch(event) {
  const competition = getCompetition(event);
  const { home, away } = getParticipants(event);
  const phase = matchState(event);
  const homeScore = home.score;
  const awayScore = away.score;
  const scoreTotal = (Number(homeScore) || 0) + (Number(awayScore) || 0);
  const timeLabel = phase === 'live'
    ? `<span class="live-dot"></span>${safe(liveClockLabel(event))}`
    : phase === 'finished' ? 'FINAL' : safe(localTime(event.date || competition.date));
  const scoreMarkup = phase === 'upcoming' || homeScore == null || awayScore == null
    ? '<span class="dash">–</span>'
    : `<span>${safe(homeScore)}</span><span class="dash">–</span><span>${safe(awayScore)}</span>`;
  return `<article class="match-row ${state.followedMatchIds.has(String(event.id)) ? 'is-followed' : ''} ${phase === 'live' ? 'is-live' : ''} ${String(state.selectedMatchId) === String(event.id) ? 'is-selected' : ''}" data-state="${phase}" data-match-id="${safe(event.id || '')}" role="button" tabindex="0" aria-expanded="${String(state.selectedMatchId) === String(event.id)}" aria-label="Ver detalle y cambios de ${safe(home.team?.displayName || home.team?.name || 'equipo local')} contra ${safe(away.team?.displayName || away.team?.name || 'equipo visitante')}">
    <div class="match-time ${phase}">${timeLabel}</div>
    ${crest(home, 'home')}
    <div class="score">${scoreMarkup}</div>
    ${crest(away, 'away')}
    ${renderGoals(event, home, away, scoreTotal)}
  </article>`;
}

function normalizeSearch(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-AR').replace(/[^a-z0-9]+/g, ' ').trim();
}
function searchDisplayDate(event) {
  const value = event?.date || getCompetition(event).date;
  if (!value) return 'Fecha y hora a confirmar';
  try {
    const date = new Date(value);
    const dateLabel = new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, day: '2-digit', month: 'short' }).format(date).replace(/\./g, '');
    const timeLabel = localTime(value);
    return dateLabel + ' · ' + timeLabel;
  } catch { return 'Fecha y hora a confirmar'; }
}
function searchLeagueName(event, leagueId) {
  const league = LEAGUES.find(item => item.id === (leagueId || event?._leagueId));
  const competition = getCompetition(event || {});
  return league?.name || competition.league?.name || competition.name || event?.league?.name || 'PARTIDO';
}
function searchTeamVariants(competitor) {
  const team = competitor?.team || competitor || {};
  const aliases = Array.isArray(team.aliases) ? team.aliases : [];
  return [
    team.displayName, team.shortDisplayName, team.name, team.location,
    team.abbreviation, team.nickname, ...aliases
  ].filter(Boolean).map(String);
}
function searchTeamName(competitor) {
  return searchTeamVariants(competitor)[0] || 'Equipo';
}
function searchMatchRecords() {
  const records = [];
  const seen = new Set();
  const add = event => {
    if (!event?.id) return;
    const id = String(event.id);
    if (seen.has(id)) return;
    seen.add(id);
    const participants = getParticipants(event);
    const home = participants.home || {};
    const away = participants.away || {};
    const homeName = searchTeamName(home);
    const awayName = searchTeamName(away);
    const scoreLabel = home.score != null && away.score != null
      ? String(home.score) + ' - ' + String(away.score)
      : 'vs';
    const leagueName = searchLeagueName(event);
    const dateLabel = searchDisplayDate(event);
    records.push({
      type: 'match',
      id,
      event,
      homeName,
      awayName,
      leagueName,
      dateLabel,
      scoreLabel,
      phase: matchState(event),
      searchText: [
        ...searchTeamVariants(home), ...searchTeamVariants(away),
        leagueName, dateLabel, scoreLabel, searchPhaseLabel(matchState(event))
      ].join(' '),
      searchPriority: 3
    });
  };
  state.matches.forEach(add);
  Object.values(state.headToHeadEvents || {}).forEach(add);
  return records;
}
function searchTeamRecords() {
  const map = new Map();
  const add = (team, event = null, leagueId = '') => {
    if (!team) return;
    const item = team.team || team;
    const variants = searchTeamVariants(item);
    const name = variants[0];
    if (!name) return;
    const id = String(item.id || team.id || '');
    const key = id || normalizeSearch(name);
    const existing = map.get(key);
    if (existing) {
      if (!existing.event && event) existing.event = event;
      if (event && !existing.leagueId) existing.leagueId = leagueId || event._leagueId || '';
      return;
    }
    const resolvedLeagueId = leagueId || event?._leagueId || '';
    map.set(key, {
      type: 'team',
      id: key,
      team: item,
      name,
      abbreviation: item.abbreviation || '',
      event,
      leagueId: resolvedLeagueId,
      searchText: variants.concat(searchLeagueName(event || {}, resolvedLeagueId)).join(' '),
      searchPriority: 2
    });
  };
  state.matches.forEach(event => {
    const participants = getParticipants(event);
    add(participants.home, event, event._leagueId);
    add(participants.away, event, event._leagueId);
  });
  Object.values(state.tableData || {}).forEach(feed => {
    (feed.tables || []).forEach(table => (table.entries || []).forEach(entry => add(entry.team, null, feed.league?.id || '')));
  });
  if (state.teamProfile?.team) add(state.teamProfile.team, selectedEventRecord(), state.teamProfile.leagueId);
  return [...map.values()];
}
function searchPlayerRecords() {
  const map = new Map();
  const add = (player, teamName, event, leagueId, teamLogo = '') => {
    if (!player) return;
    const variants = [
      player.name, player.displayName, player.fullName, player.shortName,
      player.lastName, player.surname
    ].filter(Boolean).map(String);
    const name = variants[0];
    if (!name) return;
    const id = String(player.id || normalizeSearch(name));
    const key = id + '|' + normalizeSearch(teamName);
    if (map.has(key)) return;
    map.set(key, {
      type: 'player',
      id,
      player,
      name,
      teamName: teamName || 'Equipo',
      teamLogo,
      leagueId: leagueId || event?._leagueId || '',
      event,
      searchText: variants.concat([
        teamName, player.position, player.positionCode, player.citizenship,
        player.nationality, player.jersey, player.number
      ]).filter(Boolean).join(' '),
      searchPriority: 1
    });
  };
  const event = selectedEventRecord();
  if (event && state.matchDetails) {
    const participants = getParticipants(event);
    const ratings = matchPlayerRatings(state.matchDetails, event);
    ratings.home.forEach(player => add(player, searchTeamName(participants.home), event, event._leagueId, participants.home.team?.logo || ''));
    ratings.away.forEach(player => add(player, searchTeamName(participants.away), event, event._leagueId, participants.away.team?.logo || ''));
    const lineups = extractMatchLineups(state.matchDetails, event);
    lineups.home.forEach(player => add(player, searchTeamName(participants.home), event, event._leagueId, participants.home.team?.logo || ''));
    lineups.away.forEach(player => add(player, searchTeamName(participants.away), event, event._leagueId, participants.away.team?.logo || ''));
  }
  if (state.teamProfile?.roster) {
    const profileEvent = selectedEventRecord();
    const team = state.teamProfile.team || {};
    const teamName = searchTeamName(team);
    collectRosterPlayers(state.teamProfile.roster).forEach(player => add(player, teamName, profileEvent, state.teamProfile.leagueId, team.logo || team.logos?.[0]?.href || ''));
  }
  if (state.playerProfile?.player) {
    const profileEvent = selectedEventRecord();
    add(state.playerProfile.player, state.playerProfile.teamName, profileEvent, state.playerProfile.leagueId, state.playerProfile.teamLogo);
  }
  return [...map.values()];
}
function searchRecordText(record) {
  if (record.searchText) return record.searchText;
  if (record.type === 'match') return [record.homeName, record.awayName, record.leagueName, record.dateLabel, record.phase].join(' ');
  if (record.type === 'team') return [record.name, record.abbreviation, searchLeagueName(record.event || {}, record.leagueId)].join(' ');
  return [record.name, record.teamName, record.player?.position, record.player?.citizenship, record.player?.nationality].join(' ');
}
function searchEditDistance(a, b) {
  const left = String(a || ''), right = String(b || '');
  if (left === right) return 0;
  if (!left.length) return right.length;
  if (!right.length) return left.length;
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i++) {
    let current = i;
    for (let j = 1; j <= right.length; j++) {
      const insert = previous[j] + 1;
      const remove = current + 1;
      const replace = previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1);
      current = Math.min(insert, remove, replace);
      previous[j - 1] = current;
    }
    previous[right.length] = current;
  }
  return previous[right.length];
}
function searchTermScore(haystack, term) {
  if (!term) return 0;
  if (haystack.includes(term)) return 5;
  const words = haystack.split(' ').filter(Boolean);
  if (words.some(word => word.startsWith(term))) return 3;
  if (term.length >= 4 && words.some(word => word.length >= 4 && searchEditDistance(word, term) <= 1)) return 1;
  return 0;
}
function searchRecords() {
  const type = state.searchType || 'all';
  const query = normalizeSearch(state.searchQuery);
  const sources = type === 'all'
    ? [...searchMatchRecords(), ...searchTeamRecords(), ...searchPlayerRecords()]
    : type === 'matches' ? searchMatchRecords()
      : type === 'teams' ? searchTeamRecords()
        : searchPlayerRecords();
  if (!query) return [];
  const terms = query.split(' ').filter(Boolean);
  return sources.map(record => {
    const haystack = normalizeSearch(searchRecordText(record));
    const phraseBoost = haystack.includes(query) ? 8 : 0;
    let score = phraseBoost + Number(record.searchPriority || 0);
    for (const term of terms) {
      const termScore = searchTermScore(haystack, term);
      if (!termScore) return null;
      score += termScore;
    }
    return { record, score };
  }).filter(Boolean).sort((left, right) => right.score - left.score)
    .map(item => item.record).slice(0, 24);
}
function searchPhaseLabel(phase) {
  return phase === 'live' ? 'EN VIVO' : phase === 'finished' ? 'FINAL' : 'PRÓXIMO';
}
function renderSearch() {
  const results = document.querySelector('#searchResults');
  const input = document.querySelector('#globalSearch');
  if (!results || !input) return;
  const query = normalizeSearch(state.searchQuery);
  if (!query) {
    results.innerHTML = '<div class="search-empty">Escribí para buscar partidos, equipos o jugadores.</div>';
    return;
  }
  const records = searchRecords();
  if (!records.length) {
    const hint = state.searchType === 'players' ? 'Abrí un partido o la ficha de un equipo para cargar sus jugadores.' : 'Probá con otro nombre o palabra clave.';
    results.innerHTML = '<div class="search-empty">No encontramos resultados. <span>' + hint + '</span></div>';
    return;
  }
  results.innerHTML = records.map((record, index) => {
    if (record.type === 'match') {
      return '<button type="button" class="search-result" data-search-kind="match" data-search-index="' + index + '"><span class="search-result-kind">PARTIDO · ' + safe(record.leagueName) + '</span><span class="search-result-main"><strong>' + safe(record.homeName) + ' <i>' + safe(record.scoreLabel || 'vs') + '</i> ' + safe(record.awayName) + '</strong><b>' + safe(searchPhaseLabel(record.phase)) + '</b></span><span class="search-result-meta">' + safe(record.dateLabel) + '</span></button>';
    }
    if (record.type === 'team') {
      return '<button type="button" class="search-result" data-search-kind="team" data-search-index="' + index + '"><span class="search-result-kind">EQUIPO</span><span class="search-result-main"><strong>' + safe(record.name) + '</strong><b>' + safe(record.abbreviation || 'CLUB') + '</b></span><span class="search-result-meta">' + safe(searchLeagueName(record.event || {}, record.leagueId)) + '</span></button>';
    }
    const position = record.player?.position ? ' · ' + record.player.position : '';
    return '<button type="button" class="search-result" data-search-kind="player" data-search-index="' + index + '"><span class="search-result-kind">JUGADOR</span><span class="search-result-main"><strong>' + safe(record.name) + '</strong><b>' + safe(record.teamName) + '</b></span><span class="search-result-meta">' + safe('' + (record.player?.position || 'Posición a confirmar') + position.replace(' · ' + record.player?.position, '')) + '</span></button>';
  }).join('');
  results.querySelectorAll('[data-search-index]').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.searchIndex);
    const record = records[index];
    if (!record) return;
    if (record.type === 'match') {
      openSearchMatch(record.event);
    } else if (record.type === 'team') {
      openSearchTeam(record);
    } else {
      openSearchPlayer(record);
    }
  }));
}
function resetSearchDetailState() {
  state.matchDetails = null;
  state.matchDetailsLoading = true;
  state.matchDetailsError = false;
  state.teamProfile = null;
  state.teamProfileLoading = false;
  state.teamProfileRequest += 1;
  state.playerProfile = null;
  state.playerProfileLoading = false;
  state.playerProfileRequest += 1;
  state.matchDetailRequest += 1;
}
function openSearchMatch(event) {
  if (!event) return;
  state.selectedMatchId = String(event.id);
  resetSearchDetailState();
  renderMatches();
  loadMatchDetails(event, true);
  document.querySelector('#resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function openSearchTeam(record) {
  if (record.event) {
    state.selectedMatchId = String(record.event.id);
    resetSearchDetailState();
    state.teamProfile = null;
    state.teamProfileLoading = false;
    renderMatches();
    openTeamProfile(record.event, record.team);
    document.querySelector('#resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  state.activeStandings = record.leagueId || state.activeStandings;
  state.activeTable = 0;
  renderStandings();
  document.querySelector('#tablas')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function openSearchPlayer(record) {
  if (!record.event) return;
  state.selectedMatchId = String(record.event.id);
  resetSearchDetailState();
  const player = record.player || {};
  const fakeButton = { dataset: {
    playerId: String(player.id || ''),
    playerName: player.name || player.displayName || player.fullName || '',
    playerPosition: player.position || player.positionCode || '',
    playerHeadshot: player.headshot || player.photo || '',
    playerHeight: player.displayHeight || player.height || '',
    playerAge: player.age || '',
    playerBirth: player.dateOfBirth || player.birthDate || '',
    playerNationality: player.citizenship || player.nationality || '',
    playerTeamName: record.teamName || '',
    playerTeamLogo: record.teamLogo || '',
    playerLeague: record.leagueId || record.event._leagueId || 'arg.1'
  }};
  openPlayerProfile(record.event, fakeButton);
  document.querySelector('#resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}


function summaryEmbedUrl(url) {
  const raw = String(url || '').trim();
  if (!/^https?:\/\//i.test(raw)) return '';
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('espn.com')) return '';
    let videoId = '';
    if (host === 'youtu.be') videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    if (host.includes('youtube.com')) videoId = parsed.searchParams.get('v') || parsed.pathname.match(/\/(?:shorts|embed)\/([^/?]+)/)?.[1] || '';
    if (videoId) return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(videoId) + '?autoplay=1&rel=0';
    if (host.includes('vimeo.com')) {
      const match = parsed.pathname.match(/\/(?:video\/)?(\d+)/);
      if (match) return 'https://player.vimeo.com/video/' + match[1] + '?autoplay=1';
    }
  } catch { return ''; }
  return raw;
}
function closeSummaryModal() {
  state.summaryModalUrl = '';
  const root = document.querySelector('#summaryModalRoot');
  if (root) root.innerHTML = '';
}
function youtubeSummaryUrl(query) {
  const value = String(query || '').trim();
  return value ? 'https://www.youtube.com/results?search_query=' + encodeURIComponent(value) : '';
}
function openSummaryModal(url, copy = '', query = '') {
  const raw = String(url || '').trim();
  if (!/^https?:\/\//i.test(raw)) return;
  state.summaryModalUrl = raw;
  const root = document.querySelector('#summaryModalRoot');
  if (!root) return;
  const embed = summaryEmbedUrl(raw);
  const blockedByEspn = !embed && /espn\.com/i.test(raw);
  const youtubeUrl = blockedByEspn ? youtubeSummaryUrl(query) : '';
  const externalUrl = youtubeUrl || raw;
  if (blockedByEspn) {
    try { window.open(externalUrl, '_blank', 'noopener,noreferrer'); } catch { /* El navegador puede bloquear pestañas automáticas. */ }
  }
  const fallback = '<div class="summary-embed-fallback"><strong>' + (blockedByEspn ? 'Buscando el resumen en YouTube' : 'Resumen disponible') + '</strong><p>' + safe(copy || (blockedByEspn ? 'ESPN bloquea la reproducción integrada. Se abrió YouTube con la búsqueda de este partido.' : 'La fuente no permite incrustar este video en la página.')) + '</p></div>';
  root.innerHTML = '<div class="summary-modal-backdrop" data-close-summary-modal>'
    + '<section class="summary-modal" role="dialog" aria-modal="true" aria-label="Resumen del partido">'
    + '<div class="summary-modal-heading"><div><span>VIDEO DEL PARTIDO</span><h3>RESUMEN</h3></div><button type="button" data-close-summary-modal aria-label="Cerrar resumen">×</button></div>'
    + '<div class="summary-embed-wrap' + (embed ? '' : ' is-fallback') + '">' + (embed ? '<iframe src="' + safe(embed) + '" title="Resumen del partido" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="eager"></iframe>' : fallback) + '</div>'
    + '<p class="summary-modal-note">En este link abajo está el video del partido resumen.</p>'
    + '<a class="summary-modal-external" href="' + safe(externalUrl) + '" target="_blank" rel="noopener noreferrer">' + (youtubeUrl ? 'Buscar resumen en YouTube ↗' : 'Abrir resumen completo ↗') + '</a>'
    + '</section></div>';
  root.querySelectorAll('[data-close-summary-modal]').forEach(element => element.addEventListener('click', event => {
    if (event.target === element || element.classList.contains('summary-modal-heading') === false && event.target.closest('.summary-modal-heading button')) closeSummaryModal();
  }));
  root.querySelector('.summary-modal-heading button')?.addEventListener('click', closeSummaryModal);
}

function renderMatches() {
  const list = document.querySelector('#matchList');
  const filtered = state.filter === 'all' ? state.matches : state.matches.filter(event => matchState(event) === state.filter);
  const labels = { all: 'No hay partidos programados para esta fecha.', live: 'No hay partidos en juego en este momento.', finished: 'Todavía no hay partidos finalizados.', upcoming: 'No hay próximos partidos para esta fecha.' };
  if (!state.feeds.length) {
    list.innerHTML = `<div class="empty-state">${safe(labels[state.filter] || labels.all)}</div>`;
  } else {
    list.innerHTML = state.feeds.map(feed => {
      const feedMatches = state.filter === 'all' ? feed.events : feed.events.filter(event => matchState(event) === state.filter);
      if (state.filter !== 'all' && !feedMatches.length) return '';
      const officialEvent = feed.events.find(event => event._officialSchedule);
      const seasonName = officialEvent?._officialSchedule || feed.data?.leagues?.[0]?.season?.type?.name || 'PARTIDOS DEL DÍA';
      const content = feed.error
        ? '<div class="empty-state error">No se pudieron cargar los partidos de esta liga.<br><button type="button" class="retry-feed">Reintentar</button></div>'
        : feedMatches.length ? feedMatches.map(renderMatch).join('')
          : `<div class="empty-state">${safe(state.filter === 'all' ? `No hay partidos programados para ${feed.league.name} en esta fecha.` : labels[state.filter])}</div>`;
      const tableLink = `<a href="#tablas" data-table-league="${safe(feed.league.id)}">${feed.league.isCup ? 'VER LLAVES' : 'VER TABLA'} <span>↗</span></a>`;
      const anchor = feed.league.id === 'arg.1' ? ' id="ligas"' : '';
      const selectedEvent = feedMatches.find(event => String(event.id) === String(state.selectedMatchId)) || (state.headToHeadEvents?.[String(state.selectedMatchId)]?._leagueId === feed.league.id ? state.headToHeadEvents[String(state.selectedMatchId)] : null);
      const detail = selectedEvent ? renderMatchDetails(selectedEvent) : '';
      return `<section class="competition-group ${selectedEvent ? 'has-details' : ''}"${anchor}><div class="league-heading"><span class="league-icon">${safe(feed.league.icon || '⚽')}</span><div><strong>${safe(feed.league.name)}</strong><small>${safe(seasonName)}</small></div>${tableLink}</div><div class="competition-matches">${content}</div>${detail}</section>`;
    }).join('') || `<div class="empty-state">${safe(labels[state.filter] || labels.all)}</div>`;
  }
  for (const filter of ['all', 'live', 'finished', 'upcoming']) {
    const button = document.querySelector(`[data-filter="${filter}"]`);
    const count = filter === 'all' ? state.matches.length : state.matches.filter(event => matchState(event) === filter).length;
    button.querySelector('span').textContent = count;
  }
  const goalCount = state.matches.reduce((total, event) => {
    const { home, away } = getParticipants(event);
    return total + (Number(home.score) || 0) + (Number(away.score) || 0);
  }, 0);
  document.querySelector('#dayMatches').textContent = state.matches.length;
  document.querySelector('#dayGoals').textContent = goalCount;
  const liveCount = state.matches.filter(event => matchState(event) === 'live').length;
  if (state.scoresLoaded) setLivePill(liveCount ? `${liveCount} EN JUEGO` : 'DATOS ACTUALIZADOS');
  list.querySelectorAll('.retry-feed').forEach(button => button.addEventListener('click', loadScores));
  list.querySelectorAll('.match-row[data-match-id]').forEach(row => {
    const openDetails = () => {
      const event = state.matches.find(item => String(item.id) === row.dataset.matchId);
      if (!event) return;
      if (state.selectedMatchId === String(event.id)) {
        state.selectedMatchId = null;
        state.matchDetails = null;
        state.matchDetailsLoading = false;
        state.teamProfile = null;
        state.teamProfileLoading = false;
        state.teamProfileRequest += 1;
        state.playerProfile = null;
        state.playerProfileLoading = false;
        state.playerProfileRequest += 1;
        state.matchDetailRequest += 1;
        renderMatches();
        return;
      }
      state.selectedMatchId = String(event.id);
      state.matchDetails = null;
      state.matchDetailsLoading = true;
      state.matchDetailsError = false;
      state.teamProfile = null;
      state.teamProfileLoading = false;
      state.teamProfileRequest += 1;
      state.playerProfile = null;
      state.playerProfileLoading = false;
      state.playerProfileRequest += 1;
      state.matchDetailRequest += 1;
      renderMatches();
      loadMatchDetails(event, true);
    };
    row.addEventListener('click', openDetails);
    row.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openDetails();
      }
    });
  });

  list.querySelectorAll('[data-head-to-head-id]').forEach(row => {
    const openHeadToHead = () => {
      const event = state.headToHeadEvents?.[row.dataset.headToHeadId];
      if (!event) return;
      if (state.selectedMatchId === String(event.id)) {
        state.selectedMatchId = null;
        state.matchDetails = null;
        state.matchDetailsLoading = false;
        state.matchDetailsError = false;
        state.teamProfile = null;
        state.teamProfileLoading = false;
        state.teamProfileRequest += 1;
        state.playerProfile = null;
        state.playerProfileLoading = false;
        state.playerProfileRequest += 1;
        state.matchDetailRequest += 1;
        renderMatches();
        return;
      }
      state.selectedMatchId = String(event.id);
      state.matchDetails = null;
      state.matchDetailsLoading = true;
      state.matchDetailsError = false;
      state.teamProfile = null;
      state.teamProfileLoading = false;
      state.teamProfileRequest += 1;
      state.playerProfile = null;
      state.playerProfileLoading = false;
      state.playerProfileRequest += 1;
      state.matchDetailRequest += 1;
      renderMatches();
      loadMatchDetails(event, true);
    };
    row.addEventListener('click', openHeadToHead);
    row.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openHeadToHead();
      }
    });
  });

  list.querySelector('[data-close-match-details]')?.addEventListener('click', () => {
    state.selectedMatchId = null;
    state.matchDetails = null;
    state.matchDetailsLoading = false;
    state.teamProfile = null;
    state.teamProfileLoading = false;
    state.teamProfileRequest += 1;
    state.playerProfile = null;
    state.playerProfileLoading = false;
    state.playerProfileRequest += 1;
    state.matchDetailRequest += 1;
    renderMatches();
  });
  list.querySelectorAll('[data-follow-match]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.followMatch;
    if (state.followedMatchIds.has(id)) state.followedMatchIds.delete(id);
    else state.followedMatchIds.add(id);
    writeLocalData(FOLLOWED_MATCHES_KEY, [...state.followedMatchIds]);
    renderMatches();
  }));
  list.querySelector('[data-enable-alerts]')?.addEventListener('click', enableMatchAlerts);
  list.querySelectorAll('[data-summary-url]').forEach(button => button.addEventListener('click', event => {
    event.stopPropagation();
    openSummaryModal(button.dataset.summaryUrl, button.dataset.summaryCopy || '', button.dataset.summaryQuery || '');
  }));
  list.querySelectorAll('[data-player-profile]').forEach(button => button.addEventListener('click', () => {
    const event = selectedEventRecord();
    if (event) openPlayerProfile(event, button);
  }));
  list.querySelectorAll('.player-profile-photo').forEach(image => image.addEventListener('error', () => image.remove()));
  list.querySelector('[data-back-player]')?.addEventListener('click', () => {
    state.playerProfile = null;
    state.playerProfileLoading = false;
    state.playerProfileRequest += 1;
    renderMatches();
  });
  list.querySelectorAll('[data-team-profile]').forEach(button => button.addEventListener('click', () => {
    const event = selectedEventRecord();
    if (!event) return;
    const { home, away } = getParticipants(event);
    const competitor = button.dataset.teamProfile === 'home' ? home : away;
    openTeamProfile(event, competitor);
  }));
  list.querySelectorAll('[data-team-tab]').forEach(button => button.addEventListener('click', () => {
    state.teamProfileTab = button.dataset.teamTab;
    renderMatches();
  }));
  list.querySelector('[data-back-match]')?.addEventListener('click', () => {
    state.teamProfile = null;
    state.teamProfileLoading = false;
        state.playerProfile = null;
        state.playerProfileLoading = false;
        state.playerProfileRequest += 1;
    state.teamProfileRequest += 1;
    renderMatches();
  });
  list.querySelectorAll('[data-table-league]').forEach(link => link.addEventListener('click', () => {
    state.activeStandings = link.dataset.tableLeague;
    state.activeTable = 0;
    renderStandings();
  }));
  renderSearch();
}
function openTeamProfile(event, competitor) {
  state.playerProfile = null;
  state.playerProfileLoading = false;
  state.playerProfileRequest += 1;
  const team = competitor.team || competitor;
  const teamId = String(team.id || competitor.id || '');
  const leagueId = event._leagueId || 'arg.1';
  const request = ++state.teamProfileRequest;
  state.teamProfile = {
    matchId: String(event.id),
    teamId,
    team,
    leagueId,
    roster: null,
    schedule: null,
    rosterError: !teamId,
    scheduleError: !teamId,
    updatedAt: null,
    refreshError: false
  };
  state.teamProfileTab = 'principal';
  state.teamProfileLoading = Boolean(teamId);
  renderMatches();
  if (teamId) loadTeamProfile(event, teamId, leagueId, request);
}
async function loadTeamProfile(event, teamId, leagueId, request, preserveScroll = false) {
  const league = LEAGUES.find(item => item.id === leagueId) || LEAGUES[0];
  const year = dateParts(todayKey()).year;
  const base = '/' + league.path + '/teams/' + encodeURIComponent(teamId);
  const rosterPrimary = base + '/roster?season=' + year + '&region=ar&lang=es&limit=500';
  const rosterFallback = base + '/roster?region=ar&lang=es&limit=500';
  const schedulePrimary = base + '/schedule?season=' + year + '&region=ar&lang=es';
  const scheduleFallback = base + '/schedule?region=ar&lang=es';
  const rosterRequest = fetchFromEspn(rosterPrimary).catch(() => fetchFromEspn(rosterFallback));
  const scheduleRequest = fetchFromEspn(schedulePrimary).catch(() => fetchFromEspn(scheduleFallback));
  const [rosterResult, scheduleResult] = await Promise.allSettled([rosterRequest, scheduleRequest]);
  if (request !== state.teamProfileRequest || state.teamProfile?.matchId !== String(event.id) || state.teamProfile?.teamId !== String(teamId)) return;
  const previous = state.teamProfile;
  const rosterFailed = rosterResult.status !== 'fulfilled';
  const scheduleFailed = scheduleResult.status !== 'fulfilled';
  const refreshed = !rosterFailed || !scheduleFailed;
  const scrollTop = preserveScroll ? document.querySelector('.team-profile-content')?.scrollTop || 0 : 0;
  state.teamProfile = {
    ...previous,
    roster: rosterFailed ? previous.roster : rosterResult.value,
    schedule: scheduleFailed ? previous.schedule : scheduleResult.value,
    rosterError: rosterFailed && !previous.roster,
    scheduleError: scheduleFailed && !previous.schedule,
    refreshError: rosterFailed || scheduleFailed,
    updatedAt: refreshed ? Date.now() : previous.updatedAt
  };
  state.teamProfileLoading = false;
  renderMatches();
  if (preserveScroll) {
    const content = document.querySelector('.team-profile-content');
    if (content) content.scrollTop = scrollTop;
  }
}
async function loadMatchDetails(event, keepPanel = false) {
  const matchId = String(event.id || '');
  const request = ++state.matchDetailRequest;
  const officialFixture = matchId.startsWith('official-schedule-');
  const league = LEAGUES.find(item => item.id === event._leagueId) || LEAGUES[0];
  if (!officialFixture) {
    if (!keepPanel) {
      state.matchDetailsLoading = true;
      state.matchDetailsError = false;
      renderMatches();
    }
    try {
      const summary = await fetchFromEspn(`/${league.path}/summary?event=${encodeURIComponent(matchId)}&region=ar&lang=es`);
      if (request === state.matchDetailRequest && state.selectedMatchId === matchId) {
        state.matchDetails = summary;
        state.matchDetailsError = false;
        if (state.followedMatchIds.has(matchId)) notifyMatchDetailChanges(matchId, summary, event);
      }
    } catch (error) {
      if (request === state.matchDetailRequest && state.selectedMatchId === matchId) {
        state.matchDetailsError = true;
      }
    }
  }
  if (request === state.matchDetailRequest && state.selectedMatchId === matchId) {
    state.matchDetailsLoading = false;
    renderMatches();
  }
}
async function loadScores() {
  document.querySelector('#selectedDate').textContent = formatDate(state.date).toLocaleUpperCase('es-AR');
  setFeedStatus('Buscando partidos y goles…', 'loading');
  setLivePill('CARGANDO DATOS', 'loading');
  try {
    const date = espnDate(state.date);
    const feeds = await Promise.all(LEAGUES.map(async league => {
      try {
        const data = await fetchFromEspn(`/${league.path}/scoreboard?dates=${date}&limit=100&region=ar&lang=es`);
        const clockSyncedAt = Date.now();
        const events = Array.isArray(data.events) ? data.events.map(event => ({ ...event, _leagueId: league.id, _clockSyncedAt: clockSyncedAt })) : [];
        return { league, data, events: mergeOfficialSchedule(state.date, league, events), error: false };
      } catch (error) {
        const events = mergeOfficialSchedule(state.date, league, []);
        return { league, data: null, events, error: !events.length };
      }
    }));
    if (feeds.every(feed => feed.error)) throw new Error('No se pudo obtener información de ninguna liga.');
    const previousMatches = state.matches;
    const nextMatches = feeds.flatMap(feed => feed.events);
    if (state.matchSnapshotsInitialized) notifyFollowedMatchChanges(previousMatches, nextMatches);
    state.feeds = feeds;
    state.matches = nextMatches;
    state.matchSnapshotsInitialized = true;
    refreshFollowedLiveCards(nextMatches);
    state.scoresLoaded = true;
    state.season = feeds.find(feed => feed.league.id === 'arg.1')?.data?.leagues?.[0]?.season || state.season;
    document.querySelector('#competitionLabel').textContent = 'ARGENTINA · EUROPA · SUDAMÉRICA · COPAS · ESPN';
    renderMatches();
    if (LEAGUES.find(item => item.id === state.activeStandings)?.isCup) renderStandings();
    const time = new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' }).format(new Date());
    const cadence = state.date === todayKey() ? ' · se actualiza cada minuto' : '';
    const failedFeeds = feeds.filter(feed => feed.error).length;
    if (failedFeeds) setLivePill('DATOS PARCIALES', 'error');
    const officialScheduleNote = feeds.some(feed => feed.events.some(event => event._officialSchedule)) ? ' · calendario oficial como respaldo' : '';
    setFeedStatus(`Actualizado ${time} · ${state.matches.length} partidos${officialScheduleNote}${failedFeeds ? ` · ${failedFeeds} ligas sin conexión` : cadence}`, failedFeeds ? 'error' : 'ok');
  } catch (error) {
    console.error('No se pudieron cargar los partidos de ESPN:', error);
    if (!state.scoresLoaded) {
      state.matches = [];
      state.feeds = [];
      renderMatches();
    }
    setFeedStatus(state.scoresLoaded ? 'Sin conexión · se muestran los datos de la última actualización.' : 'No se pudo conectar con los datos de partidos.', 'error');
    setLivePill('SIN CONEXIÓN', 'error');
    if (!state.scoresLoaded) {
      document.querySelector('#matchList').insertAdjacentHTML('beforeend', '<div class="empty-state error">Revisá tu conexión e intentá de nuevo.<br><button type="button" id="retryScores">Reintentar</button></div>');
      document.querySelector('#retryScores')?.addEventListener('click', loadScores);
    }
  }
}
function normalizedStats(entry) {
  return Object.fromEntries((entry.stats || []).map(stat => [String(stat.name || stat.abbreviation || '').toLowerCase().replace(/[^a-z]/g, ''), stat.displayValue ?? stat.value ?? '—']));
}
function statValue(stats, names) {
  for (const name of names) {
    const value = stats[name];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return '—';
}
function numericStat(entry, names) {
  const value = statValue(normalizedStats(entry), names);
  if (value === '—') return null;
  const parsed = Number(String(value).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}
function compareStandingsEntries(a, b) {
  const tieBreakers = [
    ['points', 'pts'],
    ['goaldifferential', 'pointdifferential', 'goaldifference', 'gd'],
    ['goalsfor', 'pointsfor', 'gf'],
    ['wins', 'w']
  ];
  for (const names of tieBreakers) {
    const aValue = numericStat(a, names);
    const bValue = numericStat(b, names);
    if (aValue !== null && bValue !== null && aValue !== bValue) return bValue - aValue;
  }
  return 0;
}
function collectStandingsTables(data) {
  const tables = [];
  function walk(node, inheritedName = '') {
    if (!node || typeof node !== 'object') return;
    const children = node.children || node.groups || node.divisions;
    if (Array.isArray(children) && children.length) {
      children.forEach(child => walk(child, child.name || child.abbreviation || inheritedName));
      return;
    }
    const container = node.standings || node;
    if (Array.isArray(container.entries) && container.entries.length) {
      tables.push({ name: node.name || node.abbreviation || inheritedName || 'Tabla general', entries: container.entries });
    }
  }
  walk(data);
  if (!tables.length && Array.isArray(data.entries)) tables.push({ name: 'Tabla general', entries: data.entries });
  return tables;
}
function rowFromEntry(entry, index, sequentialRank = false) {
  const team = entry.team || {};
  const stats = normalizedStats(entry);
  const abbreviation = team.abbreviation || team.name?.split(/\s+/).map(word => word[0]).join('').slice(0, 3) || 'FC';
  const logo = team.logo && /^https:\/\//i.test(team.logo) ? `<img class="club-logo" src="${safe(team.logo)}" alt="" loading="lazy">` : `<span class="club-crest">${safe(abbreviation)}</span>`;
  const rank = sequentialRank ? index + 1 : statValue(stats, ['rank', 'playoffrank']);
  return `<tr><td class="position">${safe(rank === '—' ? index + 1 : rank)}</td><td class="club"><span class="club-wrap">${logo}<span>${safe(team.displayName || team.name || 'Equipo')}</span></span></td><td class="points">${safe(statValue(stats, ['points', 'pts']))}</td><td>${safe(statValue(stats, ['gamesplayed', 'played', 'gp', 'matchesplayed']))}</td><td class="goal-difference">${safe(statValue(stats, ['goaldifferential', 'pointdifferential', 'goaldifference', 'gd']))}</td><td>${safe(statValue(stats, ['wins', 'w']))}</td><td>${safe(statValue(stats, ['ties', 'draws', 'd']))}</td><td>${safe(statValue(stats, ['losses', 'l']))}</td></tr>`;
}
function seasonTypeId(data) {
  return String(data.season?.type?.id ?? data.seasonType?.id ?? data.seasontype ?? '');
}
function annualNumber(entry, aliases) {
  const keys = aliases.map(name => name.toLowerCase().replace(/[^a-z]/g, ''));
  const stat = (entry.stats || []).find(item => keys.includes(String(item.name || item.abbreviation || '').toLowerCase().replace(/[^a-z]/g, '')));
  const value = Number(stat?.value ?? stat?.displayValue);
  return Number.isFinite(value) ? value : null;
}
function combineAnnualTables(apertura, clausura) {
  if (seasonTypeId(apertura) !== '5' || seasonTypeId(clausura) !== '6') return null;
  const totals = new Map();
  for (const source of [apertura, clausura]) {
    const tables = collectStandingsTables(source);
    if (!tables.length) return null;
    for (const table of tables) for (const entry of table.entries) {
      const team = entry.team || {};
      const id = String(team.id || '');
      const played = annualNumber(entry, ['gamesPlayed', 'played', 'gp']);
      const wins = annualNumber(entry, ['wins', 'w']);
      const draws = annualNumber(entry, ['ties', 'draws', 'd']);
      const losses = annualNumber(entry, ['losses', 'l']);
      const goalsFor = annualNumber(entry, ['pointsFor', 'goalsFor', 'gf']);
      const goalsAgainst = annualNumber(entry, ['pointsAgainst', 'goalsAgainst', 'ga']);
      const points = annualNumber(entry, ['points', 'pts']);
      if (!id || [played, wins, draws, losses, goalsFor, goalsAgainst, points].some(value => value === null)) return null;
      const total = totals.get(id) || { team, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 };
      total.played += played;
      total.wins += wins;
      total.draws += draws;
      total.losses += losses;
      total.goalsFor += goalsFor;
      total.goalsAgainst += goalsAgainst;
      total.points += points;
      totals.set(id, total);
    }
  }
  const sorted = [...totals.values()].sort((a, b) => b.points - a.points || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor);
  return sorted.map((total, index) => {
    const difference = total.goalsFor - total.goalsAgainst;
    const stat = (name, value) => ({ name, value, displayValue: String(value) });
    return { team: total.team, stats: [
      stat('rank', index + 1), stat('points', total.points), stat('gamesPlayed', total.played),
      { name: 'pointDifferential', value: difference, displayValue: `${difference > 0 ? '+' : ''}${difference}` },
      stat('wins', total.wins), stat('ties', total.draws), stat('losses', total.losses),
      stat('pointsFor', total.goalsFor), stat('pointsAgainst', total.goalsAgainst)
    ] };
  });
}
async function loadAnnualTable(year, currentData) {
  const currentType = seasonTypeId(currentData);
  if (currentType !== '5' && currentType !== '6') return null;
  let apertura = currentType === '5' ? currentData : null;
  let clausura = currentType === '6' ? currentData : null;
  try {
    if (!apertura) apertura = await fetchFromEspn(`/${ARG_LEAGUE}/standings?season=${year}&seasontype=5&region=ar&lang=es`, TABLE_BASE, TABLE_FALLBACK);
    if (!clausura) clausura = await fetchFromEspn(`/${ARG_LEAGUE}/standings?season=${year}&seasontype=6&region=ar&lang=es`, TABLE_BASE, TABLE_FALLBACK);
    return combineAnnualTables(apertura, clausura);
  } catch (error) {
    console.warn('La fuente no entregó las dos fases necesarias para la tabla anual.', error);
    return null;
  }
}
function cupRoundLabel(value) {
  const raw = String(value || '').trim();
  const key = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const labels = {
    'preliminary round': 'RONDA PRELIMINAR',
    'qualifying round': 'RONDA CLASIFICATORIA',
    'first round': 'PRIMERA RONDA',
    'second round': 'SEGUNDA RONDA',
    'third round': 'TERCERA RONDA',
    'fourth round': 'CUARTA RONDA',
    'fifth round': 'QUINTA RONDA',
    'round of 64': 'RONDA DE 64',
    'round of 32': 'RONDA DE 32',
    'round of 16': 'OCTAVOS DE FINAL',
    'last 16': 'OCTAVOS DE FINAL',
    'round of 8': 'CUARTOS DE FINAL',
    'quarterfinal': 'CUARTOS DE FINAL',
    'quarterfinals': 'CUARTOS DE FINAL',
    'quarter finals': 'CUARTOS DE FINAL',
    'cuartos de final': 'CUARTOS DE FINAL',
    'octavos de final': 'OCTAVOS DE FINAL',
    'semifinal': 'SEMIFINALES',
    'semifinals': 'SEMIFINALES',
    'semi finals': 'SEMIFINALES',
    'semifinales': 'SEMIFINALES',
    'final': 'FINAL'
  };
  return labels[key] || raw.toLocaleUpperCase('es-AR');
}
function cupRoundDates(entry) {
  if (entry.detail) return String(entry.detail)
    .replace(/\bJan\b/gi, 'ene').replace(/\bFeb\b/gi, 'feb').replace(/\bMar\b/gi, 'mar')
    .replace(/\bApr\b/gi, 'abr').replace(/\bMay\b/gi, 'may').replace(/\bJun\b/gi, 'jun')
    .replace(/\bJul\b/gi, 'jul').replace(/\bAug\b/gi, 'ago').replace(/\bSep\b/gi, 'sep')
    .replace(/\bOct\b/gi, 'oct').replace(/\bNov\b/gi, 'nov').replace(/\bDec\b/gi, 'dic');
  const format = value => value ? new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, day: 'numeric', month: 'short' }).format(new Date(value)) : '';
  const start = format(entry.startDate), end = format(entry.endDate);
  return start && end && start !== end ? start + ' — ' + end : start || end || 'Fechas a confirmar';
}
function renderCupRounds(data, league) {
  if (!data) return '<div class="cup-rounds-empty">' + (state.scoresLoaded ? 'No se pudo obtener el calendario de rondas desde ESPN.' : 'Cargando las rondas de la copa…') + '</div>';
  const calendars = data.leagues?.[0]?.calendar || data.calendar || [];
  const entries = (Array.isArray(calendars) ? calendars : [calendars])
    .flatMap(calendar => Array.isArray(calendar?.entries) ? calendar.entries : [])
    .filter(entry => entry?.label);
  const unique = [...new Map(entries.map(entry => [String(entry.value || '') + '|' + String(entry.label), entry])).values()];
  if (!unique.length) return '<div class="cup-rounds-empty">ESPN todavía no publicó las rondas de esta temporada. Los partidos disponibles aparecen en Resultados según la fecha elegida.</div>';
  const season = data.leagues?.[0]?.season?.displayName || data.season?.displayName || '';
  return '<div class="cup-rounds"><div class="cup-rounds-intro"><div><strong>TORNEO ELIMINATORIO</strong><span>' + safe(season || league.name) + ' · calendario de ESPN</span></div><span>PARTIDOS Y GOLES EN RESULTADOS</span></div>'
    + '<div class="cup-rounds-grid">' + unique.map((entry, index) => '<article class="cup-round-card"><span>FASE ' + safe(entry.value || String(index + 1)) + '</span><strong>' + safe(cupRoundLabel(entry.label)) + '</strong><small>' + safe(cupRoundDates(entry)) + '</small></article>').join('') + '</div>'
    + '<p>Elegí una fecha con el calendario para ver los partidos, horarios y marcadores de cada ronda.</p></div>';
}

const ARGENTINA_2027_FORMAT = {
  year: 2027,
  title: 'FORMATO 2027',
  description: '30 equipos · todos contra todos · 30 fechas · una fecha extra de clásicos o emparejamientos.',
  details: 'Apertura y Clausura: 15 fechas de fase regular y playoffs para los 16 mejores. Semifinales y finales en cancha neutral. La tabla anual suma las 30 fechas y define al campeón de Liga.'
};
function standingsYearFromData(data) {
  const values = [
    data?.season?.year, data?.season?.displayName, data?.season?.name,
    data?.leagues?.[0]?.season?.year, data?.leagues?.[0]?.season?.displayName
  ];
  for (const value of values) {
    const match = String(value || '').match(/(?:19|20)\d{2}/);
    if (match) return Number(match[0]);
  }
  return Number(dateParts(state.date || todayKey()).year);
}
function normalizeArgentina2027Tables(tables) {
  if (tables.length === 1) {
    const only = tables[0];
    return /zona|group|grupo/i.test(only.name || '') ? [{ ...only, name: 'Tabla única · fase regular' }] : tables;
  }
  if (!tables.length) return tables;
  const names = tables.map(table => String(table.name || '').toLocaleLowerCase('es-AR'));
  if (names.every(name => /zona|group|grupo/.test(name))) {
    const seen = new Set();
    const entries = tables.flatMap(table => table.entries || []).filter(entry => {
      const key = String(entry.team?.id || entry.team?.name || '');
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return [{ name: 'Tabla única · fase regular', entries }];
  }
  return tables.map((table, index) => ({
    ...table,
    name: /apertura/i.test(table.name || '') ? 'Apertura · fase regular'
      : /clausura/i.test(table.name || '') ? 'Clausura · fase regular'
      : table.name || ('Fase ' + (index + 1))
  }));
}
function renderArgentina2027Format(year, hasTables) {
  const element = document.querySelector('#argentina2027Format');
  if (!element) return;
  const isArgentina = state.activeStandings === 'arg.1';
  element.hidden = !isArgentina;
  if (!isArgentina) {
    element.innerHTML = '';
    return;
  }
  const title = year >= ARGENTINA_2027_FORMAT.year ? ARGENTINA_2027_FORMAT.title : 'PRÓXIMO FORMATO 2027';
  const note = year >= ARGENTINA_2027_FORMAT.year ? '' : ' La tabla que estás viendo corresponde a la temporada anterior.';
  element.innerHTML = '<div><strong>' + title + '</strong><span>' + safe(ARGENTINA_2027_FORMAT.description) + '</span></div>'
    + '<p>' + safe(ARGENTINA_2027_FORMAT.details + note) + (hasTables && year >= ARGENTINA_2027_FORMAT.year ? '' : ' La tabla oficial aparecerá cuando ESPN publique la temporada.') + '</p>';
}
function summaryUrlIsRelevant(url, context = '', matchTerms = []) {
  const path = String(context || '');
  const marker = /(summary|resumen|recap|report|video|highlight|watch|story|matchreport|postgame)/i.test(path);
  const relatedTeam = matchTerms.some(term => term && normalizeSearch(path).includes(term));
  return /^https?:\/\//i.test(String(url || '')) && (marker || relatedTeam);
}
function matchSummaryData(event) {
  const participants = getParticipants(event);
  const matchTerms = [
    participants.home.team?.displayName, participants.home.team?.shortDisplayName, participants.home.team?.name,
    participants.away.team?.displayName, participants.away.team?.shortDisplayName, participants.away.team?.name
  ].map(normalizeSearch).filter(term => term.length > 3);
  const texts = [];
  const links = [];
  const linkSet = new Set();
  const textSet = new Set();
  const addLink = (url, title = '') => {
    const href = String(url || '').trim();
    if (!/^https?:\/\//i.test(href) || linkSet.has(href)) return;
    linkSet.add(href);
    links.push({ url: href, title: String(title || '').trim() || 'Ver resumen en internet' });
  };
  const addText = (title, value, context) => {
    const text = String(value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (text.length < 45 || textSet.has(text) || !/(summary|resumen|recap|report|article|story|news|matchreport|postgame)/i.test(String(context || ''))) return;
    textSet.add(text);
    texts.push({ title: String(title || '').trim(), text });
  };
  const visit = (value, context = '', depth = 0) => {
    if (!value || depth > 9) return;
    if (Array.isArray(value)) {
      value.forEach(item => visit(item, context, depth + 1));
      return;
    }
    if (typeof value !== 'object') return;
    const rel = Array.isArray(value.rel) ? value.rel.join(' ') : String(value.rel || '');
    const title = value.headline || value.title || value.name || value.text || value.type?.name || '';
    const path = (context + ' ' + rel + ' ' + title).trim();
    const candidates = [value.href, value.url, value.link, value.web?.href, value.links?.web?.href];
    candidates.forEach(url => {
      if (summaryUrlIsRelevant(url, path, matchTerms)) addLink(url, title);
    });
    const text = value.description || value.summary || value.story || value.excerpt;
    if (text) {
      const combined = normalizeSearch(title + ' ' + text);
      const relatedTeam = matchTerms.some(term => combined.includes(term));
      const recapMarker = /(summary|resumen|recap|report|matchreport|highlights|match\s*story|postgame)/i.test(path + ' ' + title);
      const genericNews = /news|articles?/i.test(path);
      if ((relatedTeam && !genericNews) || recapMarker || (relatedTeam && genericNews && recapMarker)) addText(title, text, path + ' ' + (recapMarker ? 'recap' : ''));
    }
    for (const [key, child] of Object.entries(value)) {
      visit(child, (context + ' ' + key).trim(), depth + 1);
    }
  };
  visit(event);
  visit(state.matchDetails);
  texts.sort((a, b) => b.text.length - a.text.length);
  return { text: texts[0]?.text || '', title: texts[0]?.title || 'Resumen del partido', links: links.slice(0, 3) };
}
function summarySearchQuery(event) {
  const participants = getParticipants(event);
  const homeName = participants.home.team?.displayName || participants.home.team?.shortDisplayName || participants.home.team?.name || 'Local';
  const awayName = participants.away.team?.displayName || participants.away.team?.shortDisplayName || participants.away.team?.name || 'Visitante';
  const competition = getCompetition(event);
  const dateValue = event.date || competition.date || event.startDate;
  let year = '';
  if (dateValue) {
    try {
      year = new Intl.DateTimeFormat('en', { timeZone: TIME_ZONE, year: 'numeric' }).format(new Date(dateValue));
    } catch { /* Se mantiene la búsqueda sin año si la fecha no es válida. */ }
  }
  const scores = eventScore(event);
  const score = scores[0] != null && scores[1] != null
    ? String(scores[0]) + ' ' + String(scores[1])
    : '';
  return [homeName, score, awayName, 'resumen', year]
    .filter(Boolean).join(' ');
}
function renderMatchSummary(event) {
  const summary = matchSummaryData(event);
  if (!summary.links.length) return '';
  const link = summary.links[0];
  const youtubeQuery = summarySearchQuery(event);
  return '<section class="detail-section match-summary"><div class="detail-section-title"><h4>RESUMEN DEL PARTIDO</h4><span>VIDEO</span></div>'
    + '<div class="match-summary-links"><button type="button" class="summary-open-button" data-summary-url="' + safe(link.url) + '" data-summary-copy="' + safe(summary.text || '') + '" data-summary-query="' + safe(youtubeQuery) + '">RESUMEN</button></div>'
    + '<p class="match-summary-note">En este link abajo está el video del partido resumen.</p>'
    + '</section>';
}

function renderStandings() {
  const competitions = document.querySelector('#standingsCompetitions');
  const tabs = document.querySelector('#standingsTabs');
  const body = document.querySelector('#standingsBody');
  const active = state.tableData[state.activeStandings] || { tables: [], league: LEAGUES.find(item => item.id === state.activeStandings), error: false };
  const league = active.league || LEAGUES[0];
  const scoreFeed = state.feeds.find(feed => feed.league.id === league.id);
  const data = active.data || scoreFeed?.data || null;
  const tableData = active.tables || [];
  const standingsYear = standingsYearFromData(data);
  const isArgentina2027 = state.activeStandings === 'arg.1' && standingsYear >= ARGENTINA_2027_FORMAT.year;
  const displayTables = isArgentina2027 ? normalizeArgentina2027Tables(tableData) : tableData;
  const tableHead = document.querySelector('#tablas thead');
  const title = document.querySelector('#tablas .table-title-row h2');
  const allTableLink = document.querySelector('#tablas .all-table-link');
  competitions.innerHTML = LEAGUES.map(item => '<button class="competition-tab ' + (item.id === state.activeStandings ? 'active' : '') + '" data-table-competition="' + safe(item.id) + '" role="tab" aria-selected="' + (item.id === state.activeStandings) + '">' + safe(item.name) + '</button>').join('');
  competitions.querySelectorAll('[data-table-competition]').forEach(button => button.addEventListener('click', () => {
    state.activeStandings = button.dataset.tableCompetition;
    state.activeTable = 0;
    renderStandings();
  }));
  const seasonName = data?.leagues?.[0]?.season?.displayName || data?.season?.displayName || data?.season?.type?.name || 'POSICIONES';
  renderArgentina2027Format(standingsYear, displayTables.length > 0);
  document.querySelector('#tableCompetition').textContent = isArgentina2027 ? league.name + ' · 2027 · TODOS CONTRA TODOS' : (league.isCup ? league.name + ' · ' + seasonName : league.name + ' · ' + seasonName);
  title.innerHTML = isArgentina2027 ? 'LIGA 2027 <span>FASE REGULAR</span>' : (league.isCup ? 'EL CAMINO <span>A LA FINAL</span>' : 'LA TABLA <span>DE POSICIONES</span>');
  allTableLink.innerHTML = league.isCup ? 'RONDA POR RONDA <span>↗</span>' : 'TABLA COMPLETA <span>↗</span>';
  if (league.isCup) {
    tabs.innerHTML = '';
    tableHead.innerHTML = '<tr><th colspan="8">FASES DEL TORNEO</th></tr>';
    body.innerHTML = '<tr><td class="cup-rounds-cell" colspan="8">' + renderCupRounds(data, league) + '</td></tr>';
    document.querySelector('#teamCount').textContent = '—';
    return;
  }
  tableHead.innerHTML = '<tr><th class="position-col">#</th><th class="club-col">EQUIPO</th><th>PTS</th><th>PJ</th><th>DG</th><th>G</th><th>E</th><th>P</th></tr>';
  if (!tableData.length) {
    tabs.innerHTML = '';
    body.innerHTML = '<tr><td class="empty-table" colspan="8">' + (active.error ? 'No se pudieron cargar las posiciones de esta competencia.' : 'La fuente todavía no publicó una tabla para esta competencia.') + '</td></tr>';
    document.querySelector('#teamCount').textContent = '—';
    return;
  }
  state.activeTable = Math.min(state.activeTable, displayTables.length - 1);
  tabs.innerHTML = displayTables.map((table, index) => {
    const titleText = isArgentina2027 ? table.name : table.name.replace(/(?:group|grupo)\s*a/i, 'Zona A').replace(/(?:group|grupo)\s*b/i, 'Zona B');
    return '<button class="table-tab ' + (index === state.activeTable ? 'active' : '') + '" data-standings-index="' + index + '" role="tab" aria-selected="' + (index === state.activeTable) + '">' + safe(titleText.toLocaleUpperCase('es-AR')) + '</button>';
  }).join('');
  const selectedTable = displayTables[state.activeTable];
  const isAnnual = /(?:tabla\s*anual|annual)/i.test(selectedTable.name || '');
  const isArgentinaZones = !isArgentina2027 && state.activeStandings === 'arg.1' && !isAnnual && displayTables.length > 1;
  const entries = isArgentinaZones ? [...selectedTable.entries].sort(compareStandingsEntries) : selectedTable.entries;
  body.innerHTML = entries.map((entry, index) => rowFromEntry(entry, index, isArgentinaZones)).join('');
  const clubCount = new Set(displayTables.flatMap(table => table.entries.map(entry => String(entry.team?.id || entry.team?.name || '')))).size;
  document.querySelector('#teamCount').textContent = clubCount || '—';
  tabs.querySelectorAll('[data-standings-index]').forEach(button => button.addEventListener('click', () => {
    state.activeTable = Number(button.dataset.standingsIndex);
    renderStandings();
  }));
}
async function loadStandings() {
  document.querySelector('#tableStatus').textContent = 'Cargando tablas de ESPN…';
  const year = dateParts(state.date || todayKey()).year;
  const feeds = await Promise.all(LEAGUES.map(async league => {
    if (league.isCup) {
      const scoreFeed = state.feeds.find(feed => feed.league.id === league.id);
      return { league, data: scoreFeed?.data || null, tables: [], error: Boolean(scoreFeed?.error), isCup: true };
    }
    try {
      const data = await fetchFromEspn(`/${league.path}/standings?season=${year}&region=ar&lang=es`, TABLE_BASE, TABLE_FALLBACK);
      let tables = collectStandingsTables(data);
      let annualAvailable = false;
      if (league.id === ARG_LEAGUE.split('/').at(-1)) {
        const annual = await loadAnnualTable(year, data);
        if (annual?.length) {
          tables = [...tables, { name: 'Tabla anual', entries: annual }];
          annualAvailable = true;
        }
      }
      return { league, data, tables, error: false, annualAvailable };
    } catch (error) {
      console.warn(`No se pudo cargar la tabla de ${league.name}.`, error);
      return { league, data: null, tables: [], error: true, annualAvailable: false };
    }
  }));
  state.tableData = Object.fromEntries(feeds.map(feed => [feed.league.id, feed]));
  const argFeed = state.tableData['arg.1'];
  state.tables = argFeed?.tables || [];
  renderStandings();
  const time = new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' }).format(new Date());
  const leagueFeeds = feeds.filter(feed => !feed.league.isCup);
  const available = leagueFeeds.filter(feed => feed.tables.length).length;
  const argAnnual = Boolean(argFeed?.annualAvailable);
  document.querySelector('#tableStatus').textContent = `${available} de ${leagueFeeds.length} tablas de liga en ESPN · copas: rondas eliminatorias · actualizado ${time}${argAnnual ? ' · tabla anual suma Apertura y Clausura' : ''}`;
}
async function loadAll() {
  await Promise.all([loadScores(), loadStandings()]);
}
function showSiteToast(message) {
  const toast = document.querySelector('#siteToast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(showSiteToast.timer);
  showSiteToast.timer = setTimeout(() => toast.classList.remove('is-visible'), 2800);
}
async function shareSite() {
  const url = window.location.href.split('#')[0];
  const shareData = {
    title: 'Fútbol Argentino — Resultados y tablas',
    text: 'Resultados, goles, partidos y tablas en un solo lugar.',
    url
  };
  try {
    if (navigator.share) {
      await navigator.share(shareData);
      return;
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      showSiteToast('Enlace copiado. Ya podés compartirlo.');
      return;
    }
  } catch (error) {
    if (error?.name === 'AbortError') return;
  }
  window.prompt('Copiá este enlace para compartir la web:', url);
}
document.querySelectorAll('[data-share-site]').forEach(button => button.addEventListener('click', shareSite));
document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => {
  document.querySelector('.filter.active')?.classList.remove('active');
  button.classList.add('active');
  state.filter = button.dataset.filter;
  state.selectedMatchId = null;
  state.matchDetails = null;
  state.matchDetailsLoading = false;
  state.teamProfile = null;
  state.teamProfileLoading = false;
        state.playerProfile = null;
        state.playerProfileLoading = false;
        state.playerProfileRequest += 1;
  state.teamProfileRequest += 1;
  state.matchDetailRequest += 1;
  renderMatches();
}));
function selectDate(date) {
  state.date = date;
  state.selectedMatchId = null;
  state.matchDetails = null;
  state.matchDetailsLoading = false;
  state.teamProfile = null;
  state.teamProfileLoading = false;
        state.playerProfile = null;
        state.playerProfileLoading = false;
        state.playerProfileRequest += 1;
  state.teamProfileRequest += 1;
  state.matchDetailRequest += 1;
  document.querySelector('#datePicker').value = date;
  state.matches = [];
  state.feeds = [];
  state.scoresLoaded = false;
  renderMatches();
  loadAll();
}
document.querySelector('#prevDate').addEventListener('click', () => selectDate(shiftDate(state.date, -1)));
document.querySelector('#nextDate').addEventListener('click', () => selectDate(shiftDate(state.date, 1)));
document.querySelector('#todayButton').addEventListener('click', () => selectDate(todayKey()));
const datePicker = document.querySelector('#datePicker');
datePicker.value = state.date;
datePicker.addEventListener('change', () => {
  if (datePicker.value) selectDate(datePicker.value);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && state.summaryModalUrl) closeSummaryModal();
});
const assistantForm = document.querySelector('#assistantForm');
const assistantInput = document.querySelector('#assistantInput');
const assistantMessages = document.querySelector('#assistantMessages');
const assistantHistory = [];
function assistantText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}
function assistantMessage(role, text) {
  if (!assistantMessages) return;
  const message = document.createElement('div');
  message.className = 'assistant-message ' + (role === 'user' ? 'user' : 'assistant');
  const label = role === 'user' ? 'Vos' : 'Asistente de Fútbol';
  const avatar = role === 'user' ? 'TÚ' : 'FA';
  message.innerHTML = '<span class="assistant-avatar">' + avatar + '</span><div><strong>' + label + '</strong><p>' + safe(String(text || '')).replace(/\n/g, '<br>') + '</p></div>';
  assistantMessages.appendChild(message);
  assistantMessages.scrollTop = assistantMessages.scrollHeight;
}
function assistantContext() {
  return state.matches.slice(0, 40).map(event => {
    const { home, away } = getParticipants(event);
    const homeName = home.team?.displayName || home.team?.shortDisplayName || home.team?.name || 'Local';
    const awayName = away.team?.displayName || away.team?.shortDisplayName || away.team?.name || 'Visitante';
    const score = home.score != null && away.score != null ? home.score + '-' + away.score : 'próximo';
    return homeName + ' ' + score + ' ' + awayName + ' · ' + searchLeagueName(event) + ' · ' + searchDisplayDate(event);
  }).join('\n');
}
async function askFootballAssistant(question) {
  const clean = assistantText(question);
  if (!clean) return;
  assistantHistory.push({ role: 'user', content: clean });
  assistantMessage('user', clean);
  if (assistantForm) assistantForm.classList.add('is-loading');
  const submit = assistantForm?.querySelector('button[type="submit"]');
  if (submit) { submit.disabled = true; submit.textContent = 'PENSANDO…'; }
  const typing = document.createElement('div');
  typing.className = 'assistant-typing';
  typing.textContent = 'El asistente está pensando…';
  assistantMessages?.appendChild(typing);
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: assistantHistory.slice(-12),
        context: assistantContext(),
        date: state.date
      })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || 'No se pudo conectar con el asistente.');
    const answer = assistantText(payload.answer);
    if (!answer) throw new Error('El asistente no devolvió una respuesta.');
    assistantHistory.push({ role: 'assistant', content: answer });
    assistantMessage('assistant', answer);
  } catch (error) {
    assistantMessage('assistant', 'Todavía no puedo responder: ' + (error.message || 'el servicio no está configurado.') + ' Podés buscarlo gratis en Google mientras tanto.');
    const googleUrl = 'https://www.google.com/search?q=' + encodeURIComponent(clean + ' fútbol');
    const googleButton = document.createElement('a');
    googleButton.className = 'assistant-google-button';
    googleButton.href = googleUrl;
    googleButton.target = '_blank';
    googleButton.rel = 'noopener noreferrer';
    googleButton.textContent = 'BUSCAR EN GOOGLE ↗';
    assistantMessages?.appendChild(googleButton);
  } finally {
    typing.remove();
    if (assistantForm) assistantForm.classList.remove('is-loading');
    if (submit) { submit.disabled = false; submit.innerHTML = 'ENVIAR <span>↗</span>'; }
  }
}
assistantForm?.addEventListener('submit', event => {
  event.preventDefault();
  const value = assistantText(assistantInput?.value || '');
  if (!value) return;
  if (assistantInput) assistantInput.value = '';
  const query = /\\bf[uú]tbol\\b/i.test(value) ? value : value + ' fútbol';
  const googleUrl = 'https://www.google.com/search?q=' + encodeURIComponent(query);
  const opened = window.open(googleUrl, '_blank', 'noopener,noreferrer');
  if (!opened) window.location.href = googleUrl;
});
document.querySelectorAll('[data-assistant-prompt]').forEach(button => button.addEventListener('click', () => {
  if (!assistantInput) return;
  assistantInput.value = button.dataset.assistantPrompt || '';
  assistantInput.focus();
}));
const globalSearchInput = document.querySelector('#globalSearch');
const clearSearchButton = document.querySelector('#clearSearch');
const searchPlaceholders = {
  all: 'Buscá partidos, equipos o jugadores...',
  matches: 'Buscá por equipos, torneo o fecha...',
  teams: 'Buscá un equipo...',
  players: 'Buscá un jugador...'
};
document.querySelectorAll('[data-search-type]').forEach(button => button.addEventListener('click', () => {
  state.searchType = button.dataset.searchType || 'matches';
  document.querySelectorAll('[data-search-type]').forEach(item => {
    const active = item === button;
    item.classList.toggle('active', active);
    item.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  if (globalSearchInput) globalSearchInput.placeholder = searchPlaceholders[state.searchType] || searchPlaceholders.matches;
  renderSearch();
}));
globalSearchInput?.addEventListener('input', () => {
  state.searchQuery = globalSearchInput.value;
  renderSearch();
});
clearSearchButton?.addEventListener('click', () => {
  if (globalSearchInput) {
    globalSearchInput.value = '';
    globalSearchInput.focus();
  }
  state.searchQuery = '';
  renderSearch();
});
renderSearch();
loadAll();
window.setInterval(() => {
  if (state.date === todayKey()) loadScores();
}, 60_000);
window.setInterval(() => {
  if (state.date !== todayKey()) loadScores();
}, 15 * 60_000);
window.setInterval(() => {
  if (!state.selectedMatchId) return;
  const event = selectedEventRecord();
  if (!event) return;
  const id = String(event.id), finished = matchState(event) === 'finished';
  if (!finished || !state.finalDetailsLoadedFor.has(id)) {
    if (finished) state.finalDetailsLoadedFor.add(id);
    loadMatchDetails(event, true);
  }
}, 60_000);
window.setInterval(updateVisibleLiveClocks, 15_000);
window.setInterval(() => {
  const profile = state.teamProfile;
  if (!profile?.teamId || state.teamProfileLoading) return;
  const event = state.matches.find(item => String(item.id) === profile.matchId);
  if (!event) return;
  state.teamProfileLoading = true;
  const status = document.querySelector('.team-profile-updated');
  if (status) status.textContent = teamProfileStatus(profile);
  const request = ++state.teamProfileRequest;
  loadTeamProfile(event, profile.teamId, profile.leagueId, request, true);
}, 15 * 60_000);
window.setInterval(() => { loadStandings(); }, 15 * 60_000);
window.setInterval(() => {
  const id = state.selectedMatchId;
  if (!id) return;
  const event = state.matches.find(item => String(item.id) === String(id));
  if (!event || !state.weather?.[id]) return;
  delete state.weather[id];
  loadMatchWeather(event);
}, 15 * 60_000);
window.setInterval(() => {
  const id = state.selectedMatchId;
  if (!id) return;
  const event = selectedEventRecord();
  if (!event || matchState(event) === 'finished' || !state.predictions?.[id]) return;
  delete state.predictions[id];
  loadPrediction(event);
}, 15 * 60_000);
