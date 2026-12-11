import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { FIELD, THEMES, pitchImageUrl } from '../public/config.mjs';
import { loadState } from '../public/state.mjs';
import { PUBLIC_FILES } from '../server/public-files.mjs';

test('All four pitch assets use the shared dimensions and are included in both builds', async () => {
  assert.deepEqual(Object.keys(THEMES), ['realistic', 'stadium', 'club', 'tactical']);
  for (const [theme, path] of Object.entries(THEMES)) {
    const artwork = await readFile(new URL(pitchImageUrl(theme)), 'utf8');
    assert.ok(artwork.includes(`viewBox="0 0 ${FIELD.width} ${FIELD.height}"`), theme);
    assert.ok(PUBLIC_FILES.includes(path), theme);
  }
});

test('Old themes migrate for drafts and templates without changing player coordinates', () => {
  const spot = { id: '1', key: 'GK', role: 'GK', x: .02, y: .99 };
  const lineup = { formation: '3-4-2-1', spots: [spot] };
  const themes = ['grass', 'classic', 'dark', 'tactics', 'club', 'unknown'];
  const saved = { ...lineup, theme: 'dark', numbers: { 1: '37' },
    templates: themes.map((theme) => ({ name: theme, lineup: { ...lineup, theme } })) };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => JSON.stringify(saved) } });
  try {
    const state = loadState();
    assert.equal(state.theme, 'club');
    assert.equal(state.numbers['1'], '37');
    assert.deepEqual(state.templates.map((item) => item.lineup.theme),
      ['realistic', 'stadium', 'club', 'tactical', 'club', 'realistic']);
    for (const { spots } of [state, ...state.templates.map((item) => item.lineup)]) {
      assert.deepEqual(spots.find((item) => item.id === '1'), spot);
    }
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});
