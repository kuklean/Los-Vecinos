import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jersey } from '../public/jersey.mjs';

test('Jersey presets colour only the configurable layers and render one centered number', () => {
  const palettes = {
    red: ['#C8102E', '#FFD700'], yellow: ['#FFD700', '#C8102E'],
    black: ['#171717', '#FFD700'], white: ['#FFFFFF', '#171717']
  };
  for (const [kit, [fabric, trim]] of Object.entries(palettes)) {
    for (const number of ['', '7', '38']) {
      const svg = jersey(kit, number);
      assert.ok(svg.includes(`data-layer="fabric" fill="${fabric}"`));
      assert.ok(svg.includes(`data-layer="trim" fill="${trim}"`));
      const numbers = [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)];
      assert.equal(numbers.length, 1);
      assert.match(numbers[0][1], /x="160"[^>]*text-anchor="middle"/);
      assert.ok(numbers[0][1].includes(`fill="${trim}"`));
      assert.equal(numbers[0][2], number);
    }
  }
});

test('Each jersey instance owns every reference to its SVG definitions', () => {
  const seen = new Set();
  for (const kit of ['red', 'yellow', 'black', 'white']) {
    const svg = jersey(kit);
    const ids = [...svg.matchAll(/\bid="([^"\s]+)"/g)].map(([, id]) => id);
    assert.ok(ids.length > 10);
    for (const id of ids) {
      assert.equal(seen.has(id), false);
      seen.add(id);
    }
    for (const [, href, url] of svg.matchAll(/(?:href="#([^"\s]+)")|(?:url\(#([^\s)]+)\))/g)) {
      assert.ok(ids.includes(href ?? url), href ?? url);
    }
  }
});
