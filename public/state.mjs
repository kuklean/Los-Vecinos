import { DEFAULT_FORMATION, FORMATIONS, KITS, THEMES } from './config.mjs';

const key = 'los-vecinos-lineup-v1';
const validId = (id) => typeof id === 'string' && /^\d+$/.test(id);
const normalized = (value) => typeof value === 'number' && value >= 0 && value <= 1;
const member = (object, value) => Object.hasOwn(object, value);
const previousThemes = { grass: 'realistic', classic: 'stadium', dark: 'club', tactics: 'tactical' };
export const freshBoard = (formation) => (FORMATIONS[formation] ?? []).map((spot) => ({ ...spot }));

function readLineup(value) {
  const formation = value?.formation === 'free' || member(FORMATIONS, value?.formation) ? value.formation : DEFAULT_FORMATION;
  const theme = member(previousThemes, value?.theme) ? previousThemes[value.theme] : value?.theme;
  let spots = freshBoard(formation);
  if (Array.isArray(value?.spots)) {
    const seen = new Set();
    const saved = value.spots.filter((spot) => {
      if (!spot || !validId(spot.id) || seen.has(spot.id) || !normalized(spot.x) || !normalized(spot.y)) return false;
      seen.add(spot.id);
      return true;
    });
    if (formation === 'free') {
      spots = saved.map(({ id, role, x, y }) => ({ id, key: 'free-' + id, role: role === 'GK' ? 'GK' : '', x, y }));
    } else {
      for (const { id, key, x, y } of saved) {
        const slot = spots.find((spot) => spot.key === key && !spot.id) ?? spots.find((spot) => !spot.id);
        if (slot) Object.assign(slot, { id, x, y });
      }
    }
  }
  return { formation, spots,
    kit: member(KITS, value?.kit) ? value.kit : 'red',
    keeper: member(KITS, value?.keeper) ? value.keeper : 'black',
    theme: member(THEMES, theme) ? theme : 'realistic' };
}

export function loadState() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { saved = null; }
  const numbers = Object.fromEntries(Object.entries(saved?.numbers ?? {}).filter(([id, n]) => validId(id) && /^(0|[1-9]\d?)$/.test(n)));
  const templates = Array.isArray(saved?.templates)
    ? saved.templates.filter((entry) => typeof entry?.name === 'string').map(({ name, lineup }) => ({ name, lineup: readLineup(lineup) }))
    : [];
  return { ...readLineup(saved), numbers, templates, lang: saved?.lang === 'ru' ? 'ru' : 'uk' };
}

export function saveState(state) {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch { return false; }
  return true;
}

export function snapshot(state) {
  const { formation, spots, kit, keeper, theme } = state;
  return { formation, spots: spots.map((spot) => ({ ...spot })), kit, keeper, theme };
}

export function removeUnavailable(state, players) {
  const ids = new Set(players.map((player) => player.id));
  for (const lineup of [state, ...state.templates.map((item) => item.lineup)]) {
    lineup.spots = lineup.spots.filter((spot) => lineup.formation !== 'free' || ids.has(spot.id));
    lineup.spots.forEach((spot) => { if (!ids.has(spot.id)) spot.id = null; });
  }
}

export function changeFormation(state, formation) {
  const used = state.spots.filter((spot) => spot.id);
  if (formation !== 'free' && used.length > 11) return false;
  state.formation = formation;
  if (formation === 'free') {
    state.spots = used.map((spot) => ({ ...spot, key: 'free-' + spot.id }));
    return true;
  }
  state.spots = freshBoard(formation);
  const remaining = used.filter((previous) => {
    const match = state.spots.find((spot) => spot.role === previous.role && !spot.id);
    if (!match) return true;
    match.id = previous.id;
    return false;
  });
  for (const previous of remaining) {
    const available = state.spots.filter((spot) => !spot.id);
    const candidates = available.filter((spot) => spot.role !== 'GK');
    const slot = (candidates.length ? candidates : available).reduce((best, spot) =>
      distance(spot, previous) < distance(best, previous) ? spot : best);
    slot.id = previous.id;
  }
  return true;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function placePlayer(state, player, target, point, moveOnEmptySpace) {
  const source = state.spots.find((spot) => spot.id === player.id);
  if (source === target && target) return;
  if (target) {
    const replaced = target.id;
    if (state.formation === 'free' && !source) return placePlayer(state, player, null, point, false);
    target.id = player.id;
    if (source) source.id = replaced;
    return;
  }
  if (source && moveOnEmptySpace) {
    Object.assign(source, point);
    return;
  }
  if (state.formation === 'free') {
    if (source) Object.assign(source, point);
    else state.spots.push({ ...point, key: 'free-' + player.id, id: player.id, role: player.position === 'GK' ? 'GK' : '' });
    return;
  }
  const empty = state.spots.filter((spot) => !spot.id);
  if (!empty.length) return;
  const closest = empty.reduce((best, spot) => distance(spot, point) < distance(best, point) ? spot : best);
  closest.id = player.id;
  Object.assign(closest, point);
}

export function removePlayer(state, id) {
  if (state.formation === 'free') state.spots = state.spots.filter((spot) => spot.id !== id);
  else {
    const spot = state.spots.find((item) => item.id === id);
    if (spot) spot.id = null;
  }
}
