import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseRoster } from '../scripts/build-pages.mjs';

const snapshot = (updatedAt) => ({
  updatedAt,
  players: [{ id: '123', nickname: 'A', position: 'CM', profile: 'https://proclubs.ru/users/123' }]
});
const seed = snapshot('2026-12-10T12:00:00Z');
const previous = snapshot('2026-12-11T12:00:00Z');
const current = snapshot('2026-12-11T16:37:04Z');
const noAcf = async () => { throw new Error('ACF unavailable'); };
const options = { sync: true, siteUrl: 'https://example.test/Los-Vecinos/' };

test('Pages build packages the seed without network in default mode', async () => {
  assert.deepEqual(await chooseRoster(seed, { obtainRoster: noAcf }), seed);
});

test('Pages build publishes a fresh snapshot with only public roster fields', async () => {
  const latest = { ...current, players: [{ ...current.players[0], unused: 'discarded' }] };
  assert.deepEqual(await chooseRoster(seed, {
    ...options, obtainRoster: async () => latest, obtainPrevious: async () => previous
  }), current);
});

test('ACF failure preserves the latest published snapshot', async () => {
  assert.deepEqual(await chooseRoster(seed, {
    ...options, obtainRoster: noAcf, obtainPrevious: async () => previous
  }), previous);
  assert.deepEqual(await chooseRoster(seed, {
    ...options, obtainRoster: noAcf, obtainPrevious: async () => null
  }), seed);
});

test('An unavailable ACF and existing snapshot block a stale deployment', async () => {
  await assert.rejects(chooseRoster(seed, { ...options, obtainRoster: noAcf, obtainPrevious: noAcf }),
    /Retaining the existing deployment/);
});
