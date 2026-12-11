import { FIELD, FIELD_GUTTER, FORMATIONS, KITS, THEMES, pitchImageUrl } from './config.mjs';
import { dictionary } from './i18n.mjs';
import { LIVE_ROSTER, requestRoster } from './roster.mjs';
import { escape, fieldCoords, kitIcon, normalizedCoords, playerToken } from './graphics.mjs';
import { exportLineup } from './export.mjs';
import { changeFormation, freshBoard, loadState, placePlayer, removePlayer, removeUnavailable, saveState, snapshot } from './state.mjs';

const state = loadState();
const $ = (id) => document.getElementById(id);
const t = (key) => dictionary[state.lang][key];
const pitch = $('pitch');
const pitchBase = $('pitch-base');
pitch.setAttribute('viewBox', [-FIELD_GUTTER, -FIELD_GUTTER,
  FIELD.width + 2 * FIELD_GUTTER, FIELD.height + 2 * FIELD_GUTTER].join(' '));
pitchBase.setAttribute('width', FIELD.width);
pitchBase.setAttribute('height', FIELD.height);
const rosterList = $('roster-list');
const locale = () => state.lang === 'uk' ? 'uk-UA' : 'ru-RU';
const formationName = () => state.formation === 'free' ? t('free') : state.formation;
const mobileLayout = matchMedia('(max-width: 999px)');
const numbered = new Map();
let selectedId = null;
let drag;
let ignoreClick = false;
let updatedAt;
let rosterStatus;
let settingsStatus;
let search = '';
let loaded = false;

function persist() {
  if (!saveState(state)) settingMessage('storageError');
}

function settingMessage(key) {
  settingsStatus = key;
  $('settings-message').textContent = key ? t(key) : '';
}

function rosterMessage(key) {
  rosterStatus = key;
  $('roster-message').textContent = key ? t(key) : '';
}

function renderSettings() {
  $('formation').innerHTML = [...Object.keys(FORMATIONS), 'free'].map((name) =>
    `<option value="${name}">${name === 'free' ? t('free') : name}</option>`).join('');
  $('formation').value = state.formation;
  $('themes').innerHTML = Object.keys(THEMES).map((theme) =>
    `<button type="button" class="theme" data-theme="${theme}" aria-pressed="${theme === state.theme}">
      <img class="theme-preview" src="${escape(pitchImageUrl(theme))}" alt=""><span>${t(theme)}</span>
    </button>`).join('');
  for (const [element, name] of [['kits', 'kit'], ['keepers', 'keeper']]) {
    $(element).innerHTML = Object.keys(KITS).map((kit) =>
      `<button type="button" class="kit" data-kit="${kit}" aria-pressed="${state[name] === kit}" aria-label="${t(kit)}" title="${t(kit)}">${kitIcon(kit)}</button>`).join('');
  }
}

function renderTemplates(selected = $('template-list').value) {
  const select = $('template-list');
  select.replaceChildren(new Option(t('selectTemplate'), ''));
  state.templates.forEach(({ name }, index) => select.add(new Option(name, index)));
  select.value = selected;
  if (select.selectedIndex < 0) select.selectedIndex = 0;
  $('load-template').disabled = $('remove-template').disabled = select.value === '';
}

function renderBoard() {
  const count = state.spots.filter((spot) => numbered.has(spot.id)).length;
  $('board-title').textContent = formationName();
  $('board-count').textContent = t('count') + ' · ' + count + (state.formation === 'free' ? '' : ' / 11');
  $('pitch-title').textContent = t('pitchName');
  const artwork = pitchImageUrl(state.theme);
  if (pitchBase.getAttribute('href') !== artwork) pitchBase.setAttribute('href', artwork);
  $('pitch-players').innerHTML = state.spots.map((spot) =>
    playerToken(spot, numbered.get(spot.id), state, true, selectedId !== null && spot.id === selectedId)).join('');
  $('board-note').textContent = selectedId
    ? t('selected') + ' · ' + numbered.get(selectedId).nickname + ' — ' + t(state.formation === 'free' ? 'freeHint' : 'selectHint')
    : t(state.formation === 'free' ? 'freeHint' : 'dragHint');
  $('player-actions').hidden = !selectedId;
  $('remove-player').hidden = !state.spots.some((spot) => spot.id === selectedId && spot.id !== null);
}

function groupFor(code) {
  if (code === 'GK') return 'goalie';
  if (/(CB|LB|RB|WB|SW)$/.test(code)) return 'defender';
  if (/(M|DM|AM)$/.test(code)) return 'midfield';
  if (/(ST|CF|W|F|S)$/.test(code)) return 'forward';
  return 'other';
}

function renderRoster() {
  const selected = document.activeElement?.closest('.player-row')?.querySelector('.player-pick')?.dataset.player;
  $('roster-count').textContent = numbered.size;
  $('roster-count').title = t('allPlayers');
  $('roster-time').textContent = updatedAt
    ? t('updated') + ' · ' + new Intl.DateTimeFormat(locale(), { dateStyle: 'short', timeStyle: 'short' }).format(new Date(updatedAt))
    : t('noDate');
  const inLineup = new Set(state.spots.map((spot) => spot.id));
  const results = [...numbered.values()]
    .filter(({ nickname }) => nickname.toLocaleLowerCase(locale()).includes(search))
    .sort((a, b) => a.position.localeCompare(b.position) || a.nickname.localeCompare(b.nickname, locale()));
  const groupNames = ['goalie', 'defender', 'midfield', 'forward', 'other'];
  rosterList.innerHTML = groupNames.map((group) => {
    const members = results.filter(({ position }) => groupFor(position) === group);
    if (!members.length) return '';
    return `<section><h3>${t(group)}</h3>${members.map(({ nickname, position, profile, id }) => {
      const active = inLineup.has(id);
      return `<div class="player-row${selectedId === id ? ' active' : ''}">
        <button type="button" class="player-pick" data-player="${id}" aria-pressed="${selectedId === id}">
          <span class="player-pos">${escape(position)}</span>
          <span class="player-copy"><span class="player-nick">${escape(nickname)}</span>${active ? `<span class="player-on">${t('onPitch')}</span>` : ''}</span>
        </button>
        <a class="profile" href="${escape(profile)}" target="_blank" rel="noopener noreferrer" aria-label="${t('profile')} · ${escape(nickname)}" title="${t('profile')}">↗</a>
        <input class="number" data-number="${id}" value="${state.numbers[id] ?? ''}" aria-label="${t('number')} · ${escape(nickname)}"
               title="${t('number')}" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="—">
      </div>`;
    }).join('')}</section>`;
  }).join('') || `<p class="empty">${t(loaded && numbered.size ? 'noneFound' : 'noRoster')}</p>`;
  if (selected && document.activeElement === document.body) rosterList.querySelector(`[data-player="${selected}"]`)?.focus({ preventScroll: true });
}

function renderLanguage() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll('[data-i18n]').forEach((element) => { element.textContent = t(element.dataset.i18n); });
  $('refresh').querySelector('span').textContent = t(LIVE_ROSTER ? 'refresh' : 'checkRoster');
  document.querySelectorAll('[data-lang]').forEach((element) => element.setAttribute('aria-pressed', element.dataset.lang === state.lang));
  $('search').placeholder = t('search');
  $('template-name').placeholder = t('templateName');
  $('remove-template').setAttribute('aria-label', t('removeTemplate'));
  $('cancel-player').setAttribute('aria-label', t('cancel'));
  search = $('search').value.trim().toLocaleLowerCase(locale());
  settingMessage(settingsStatus);
  rosterMessage(rosterStatus);
  renderSettings();
  renderTemplates();
  renderRoster();
  renderBoard();
}

function update() {
  persist();
  renderBoard();
  renderRoster();
}

function selectPlayer(id) {
  selectedId = selectedId === id ? null : id;
  renderBoard();
  renderRoster();
}

function pointFor(event) {
  const view = pitch.createSVGPoint();
  view.x = event.clientX;
  view.y = event.clientY;
  return normalizedCoords(view.matrixTransform(pitch.getScreenCTM().inverse()));
}

function spotFor(element) {
  const key = element?.closest('[data-spot]')?.dataset.spot;
  return state.spots.find((spot) => spot.key === key);
}

function applyPlacement(id, element, point, moveOnEmptySpace = false) {
  const player = numbered.get(id);
  if (!player) return;
  placePlayer(state, player, spotFor(element), point, moveOnEmptySpace);
  selectedId = null;
  update();
}

function tapPitch(event, spot) {
  if (selectedId) {
    const point = spot ?? pointFor(event);
    applyPlacement(selectedId, event.target, point);
  } else if (spot?.id && numbered.has(spot.id)) {
    const id = spot.id;
    selectPlayer(id);
    const newToken = [...pitch.querySelectorAll('[data-spot]')].find((token) => token.dataset.spot === spot.key);
    newToken?.focus({ preventScroll: true });
  }
}

pitch.addEventListener('click', (event) => {
  if (!ignoreClick) tapPitch(event, spotFor(event.target));
});
pitch.addEventListener('keydown', (event) => {
  const spot = spotFor(event.target);
  if (!spot || !['Enter', ' ', 'Delete', 'Backspace'].includes(event.key)) return;
  event.preventDefault();
  if (['Delete', 'Backspace'].includes(event.key)) {
    if (spot.id) { if (selectedId === spot.id) selectedId = null; removePlayer(state, spot.id); update(); }
  } else tapPitch(event, spot);
  [...pitch.querySelectorAll('[data-spot]')].find((token) => token.dataset.spot === spot.key)?.focus({ preventScroll: true });
});

pitch.addEventListener('pointerdown', (event) => {
  const spot = spotFor(event.target);
  const token = event.target.closest('[data-spot]');
  if (event.button !== 0 || !spot?.id || !numbered.has(spot.id) || drag) return;
  drag = { pointer: event.pointerId, id: spot.id, x: event.clientX, y: event.clientY, token, moving: false };
});
pitch.addEventListener('pointermove', (event) => {
  if (!drag || drag.pointer !== event.pointerId) return;
  if (!drag.moving && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) return;
  if (!drag.moving) {
    pitch.setPointerCapture(event.pointerId);
    drag.moving = true;
    drag.token.setAttribute('pointer-events', 'none');
    $('pitch-players').append(drag.token);
  }
  const [x, y] = fieldCoords(pointFor(event));
  drag.token.setAttribute('transform', `translate(${x} ${y})`);
});
function finishDrag(event, commit) {
  if (!drag || event.pointerId !== drag.pointer) return;
  const { id, moving } = drag;
  drag = null;
  if (!moving) return;
  ignoreClick = true;
  setTimeout(() => { ignoreClick = false; }, 0);
  const target = document.elementFromPoint(event.clientX, event.clientY);
  if (commit && pitch.contains(target)) applyPlacement(id, target, pointFor(event), true);
  else renderBoard();
}
document.addEventListener('pointerup', (event) => finishDrag(event, true));
document.addEventListener('pointercancel', (event) => finishDrag(event, false));

let rosterDrag;
rosterList.addEventListener('pointerdown', (event) => {
  const id = event.target.closest('[data-player]')?.dataset.player;
  if (!id || event.button !== 0 || event.pointerType !== 'mouse') return;
  rosterDrag = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY };
});
document.addEventListener('pointermove', (event) => {
  if (rosterDrag?.pointer !== event.pointerId) return;
  if (!rosterDrag.ghost) {
    if (Math.hypot(event.clientX - rosterDrag.x, event.clientY - rosterDrag.y) < 6) return;
    const ghost = document.createElement('div');
    ghost.className = 'roster-drag-ghost';
    ghost.textContent = numbered.get(rosterDrag.id)?.nickname ?? '';
    ghost.setAttribute('aria-hidden', 'true');
    document.body.append(ghost);
    rosterDrag.ghost = ghost;
  }
  rosterDrag.ghost.style.transform = 'translate(' + (event.clientX + 12) + 'px, ' + (event.clientY + 12) + 'px)';
});
function finishRosterDrag(event, commit) {
  if (rosterDrag?.pointer !== event.pointerId) return;
  const { id, ghost } = rosterDrag;
  rosterDrag = null;
  if (!ghost) return;
  ghost.remove();
  ignoreClick = true;
  setTimeout(() => { ignoreClick = false; }, 0);
  const target = document.elementFromPoint(event.clientX, event.clientY);
  if (commit && pitch.contains(target)) applyPlacement(id, target, pointFor(event), true);
}
document.addEventListener('pointerup', (event) => finishRosterDrag(event, true));
document.addEventListener('pointercancel', (event) => finishRosterDrag(event, false));

rosterList.addEventListener('click', (event) => {
  if (ignoreClick) return;
  const id = event.target.closest('[data-player]')?.dataset.player;
  if (!id) return;
  selectPlayer(id);
  if (selectedId && mobileLayout.matches) $('board-title').scrollIntoView({ block: 'start' });
});
rosterList.addEventListener('input', (event) => {
  const { target } = event;
  const id = target.dataset.number;
  if (!numbered.has(id)) return;
  const digits = target.value.replace(/[^0-9]/g, '').slice(0, 2);
  target.value = digits ? String(Number(digits)) : '';
  if (target.value) state.numbers[id] = target.value;
  else delete state.numbers[id];
  persist();
  renderBoard();
});

document.querySelector('.language').addEventListener('click', (event) => {
  if (!event.target.dataset.lang) return;
  state.lang = event.target.dataset.lang;
  persist();
  renderLanguage();
});
$('formation').addEventListener('change', (event) => {
  if (!changeFormation(state, event.target.value)) {
    event.target.value = state.formation;
    settingMessage('tooMany');
    return;
  }
  settingMessage(null);
  update();
});
function bindSettings(id, data, field) {
  $(id).addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    state[field] = button.dataset[data];
    for (const option of $(id).querySelectorAll('button')) option.setAttribute('aria-pressed', option === button);
    persist();
    renderBoard();
  });
}
bindSettings('themes', 'theme', 'theme');
bindSettings('kits', 'kit', 'kit');
bindSettings('keepers', 'kit', 'keeper');

$('clear').addEventListener('click', () => {
  state.spots = freshBoard(state.formation);
  selectedId = null;
  update();
});
$('remove-player').addEventListener('click', () => {
  removePlayer(state, selectedId);
  selectedId = null;
  update();
});
$('cancel-player').addEventListener('click', () => selectPlayer(selectedId));
$('open-roster').addEventListener('click', () => {
  $('roster').scrollIntoView({ block: 'start' });
  $('search').focus({ preventScroll: true });
});
$('search').addEventListener('input', (event) => {
  search = event.target.value.trim().toLocaleLowerCase(locale());
  renderRoster();
});
$('export').addEventListener('click', async () => {
  $('export').disabled = true;
  settingMessage('exporting');
  try {
    await exportLineup({ ...snapshot(state), numbers: { ...state.numbers } }, new Map(numbered),
      formationName(), Number($('format').value));
    settingMessage(null);
  } catch (error) {
    console.error(error);
    settingMessage('exportError');
  } finally {
    $('export').disabled = false;
  }
});

$('template-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = $('template-name');
  const name = input.value.trim().slice(0, 50);
  if (!name) return;
  let index = state.templates.findIndex((entry) => entry.name === name);
  if (index < 0) index = state.templates.length;
  state.templates[index] = { name, lineup: snapshot(state) };
  settingMessage('templateSaved');
  persist();
  renderTemplates(String(index));
  input.value = '';
});
$('template-list').addEventListener('change', () => renderTemplates());
$('load-template').addEventListener('click', () => {
  const template = state.templates[$('template-list').value];
  if (!template) return;
  Object.assign(state, snapshot(template.lineup));
  selectedId = null;
  renderSettings();
  update();
});
$('remove-template').addEventListener('click', () => {
  if ($('template-list').value === '') return;
  state.templates.splice(Number($('template-list').value), 1);
  persist();
  renderTemplates('');
});

async function getRoster(refresh = false) {
  $('refresh').disabled = true;
  if (refresh) rosterMessage(LIVE_ROSTER ? 'waiting' : 'checkingRoster');
  try {
    const response = await requestRoster(refresh);
    if (response.status === 429) { rosterMessage('rate'); return; }
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const result = await response.json();
    const unchanged = result.updatedAt === updatedAt;
    updatedAt = result.updatedAt;
    numbered.clear();
    result.players.forEach((player) => numbered.set(player.id, player));
    if (!numbered.has(selectedId)) selectedId = null;
    removeUnavailable(state, result.players);
    loaded = true;
    rosterMessage(refresh ? (!LIVE_ROSTER && unchanged ? 'latestPublished' : 'synced') : null);
    update();
  } catch (error) {
    console.error(error);
    rosterMessage(refresh && LIVE_ROSTER ? 'syncError' : 'rosterError');
  } finally {
    $('refresh').disabled = false;
  }
}
$('refresh').addEventListener('click', () => getRoster(true));
renderLanguage();
getRoster();
