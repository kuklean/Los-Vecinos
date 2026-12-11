import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { FORMATIONS } from '../public/config.mjs';
import { changeFormation, freshBoard, placePlayer, removePlayer, removeUnavailable } from '../public/state.mjs';
import { parseRoster } from '../server/acf.mjs';

const player = (id, position = 'CM') => ({ id: String(id), position });
const row = (id, nickname, position) => `<tr><td><span class="squad-primary-identity">
  <a target="_blank" href="/users/${id}">${nickname}</a></span></td><td>
  <span class="field-position-code">${position}</span></td><td>99.7</td></tr>`;
const page = (rows) => `<img src="/cdn/teams/middle/recovered-19893.png">
<div class="squad-view squad-view-list uiblock-white"><table><tbody>${rows}</tbody></table></div>`;

test('ACF reader preserves IDs and official nicknames, ignoring stats and card duplicates', () => {
  const starter = row(42, 'Кіт &amp; Fox', 'LCM');
  assert.deepEqual(parseRoster(page(starter + starter + row(65, 'Duo', 'GK')) + row(99, 'Other club', 'ST')), [
    { id: '42', nickname: 'Кіт & Fox', profile: 'https://proclubs.ru/users/42', position: 'LCM' },
    { id: '65', nickname: 'Duo', profile: 'https://proclubs.ru/users/65', position: 'GK' }
  ]);
  assert.throws(() => parseRoster(page(starter + row(42, 'Duo', 'ST'))));
  assert.throws(() => parseRoster(page(row('wrong', 'Broken', 'ST'))));
  assert.throws(() => parseRoster(page('')));
  assert.throws(() => parseRoster('captcha'));
});

test('Bundled roster has unique ACF profiles and a valid timestamp', async () => {
  const data = JSON.parse(await readFile(new URL('../data/roster.seed.json', import.meta.url)));
  assert.ok(Number.isFinite(Date.parse(data.updatedAt)));
  assert.ok(data.players.length > 0);
  assert.equal(new Set(data.players.map(({ id }) => id)).size, data.players.length);
  assert.ok(data.players.every(({ id, profile, position }) => profile === 'https://proclubs.ru/users/' + id && position));
});

test('Each of the 13 formation boards has eleven unique positions and a keeper at the bottom', () => {
  assert.equal(Object.keys(FORMATIONS).length, 13);
  for (const slots of Object.values(FORMATIONS)) {
    assert.equal(slots.length, 11);
    assert.equal(new Set(slots.map(({ key }) => key)).size, 11);
    const keeper = slots.find(({ role }) => role === 'GK');
    assert.ok(slots.every(({ y }) => keeper.y >= y));
  }
});

test('Swap, move and change formation preserve IDs and custom numbers', () => {
  const state = { formation: '3-4-2-1', spots: freshBoard('3-4-2-1'), numbers: { 1: '17', 2: '8' } };
  const [left, right] = state.spots;
  placePlayer(state, player(1), left, left);
  placePlayer(state, player(2), right, right);
  placePlayer(state, player(1), right, right);
  assert.equal(left.id, '2');
  assert.equal(right.id, '1');
  placePlayer(state, player(1), null, { x: .40, y: .61 }, true);
  assert.equal(right.x, .40);
  assert.equal(changeFormation(state, '5-4-1'), true);
  assert.deepEqual(state.spots.flatMap(({ id }) => id ? [id] : []).sort(), ['1', '2']);
  assert.deepEqual(state.numbers, { 1: '17', 2: '8' });
});

test('Free positions support more than eleven without dropping players on conversion', () => {
  const state = { formation: 'free', spots: [], numbers: { 2: '10' }, templates: [] };
  for (let i = 1; i <= 12; i++) placePlayer(state, player(i), null, { x: .5, y: i / 14 });
  assert.equal(changeFormation(state, '3-4-2-1'), false);
  assert.equal(state.spots.length, 12);
  removePlayer(state, '12');
  assert.equal(changeFormation(state, '3-4-2-1'), true);
  removeUnavailable(state, [{ id: '1' }, { id: '3' }]);
  assert.equal(state.spots.filter(({ id }) => id).length, 2);
  assert.equal(state.numbers['2'], '10');
});
