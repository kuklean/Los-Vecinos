export const SOURCE = 'https://proclubs.ru/clubs/squad/19893';
const origin = new URL(SOURCE).origin;
const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };

function htmlText(value) {
  return value.replace(/<[^>]*>/g, '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, key) => {
    if (key[0] !== '#') return entities[key] ?? entity;
    const code = key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  }).replace(/\s+/g, ' ').trim();
}

export function parseRoster(html) {
  const list = html.match(/<div\b[^>]*class="[^"]*\bsquad-view-list\b[^"]*"[^>]*>[\s\S]*?<table\b[^>]*>([\s\S]*?)<\/table>/i)?.[1];
  if (!list || !html.includes('/cdn/teams/middle/recovered-19893.png')) {
    throw new Error('ACF squad table or club identifier is missing');
  }

  const players = new Map();
  for (const [, row] of list.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    if (!/squad-primary-identity|field-position-code/.test(row)) continue;
    const identity = row.match(/<span\b[^>]*class="[^"]*\bsquad-primary-identity\b[^"]*"[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const position = row.match(/<span\b[^>]*class="[^"]*\bfield-position-code\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
    const profile = identity && new URL(identity[1], origin);
    const id = profile?.origin === origin && profile.pathname.match(/^\/users\/(\d+)\/?$/)?.[1];
    const nickname = identity && htmlText(identity[2]);
    if (!id || !nickname || !position || !htmlText(position[1])) throw new Error('Unrecognized ACF player row');
    const player = { id, nickname, profile: origin + '/users/' + id, position: htmlText(position[1]).toUpperCase() };
    if (players.has(id) && JSON.stringify(players.get(id)) !== JSON.stringify(player)) {
      throw new Error('Conflicting ACF rows for one profile');
    }
    players.set(id, player);
  }

  // An empty or incomplete table can be an upstream error. Keep the known roster.
  if (!players.size) throw new Error('ACF returned an empty roster');
  return [...players.values()];
}

export async function fetchRoster() {
  const response = await fetch(SOURCE, {
    redirect: 'error',
    signal: AbortSignal.timeout(12_000),
    headers: { Accept: 'text/html', 'User-Agent': 'LosVecinosLineupBuilder/0.1' }
  });
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
    throw new Error('ACF returned HTTP ' + response.status);
  }
  return { updatedAt: new Date().toISOString(), players: parseRoster(await response.text()) };
}
