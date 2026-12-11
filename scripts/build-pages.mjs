import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fetchRoster } from '../server/acf.mjs';
import { PUBLIC_FILES } from '../server/public-files.mjs';

const root = new URL('../', import.meta.url);
const seedUrl = new URL('data/roster.seed.json', root);
const publicUrl = new URL('public/', root);
const outputUrl = new URL('dist/', root);

function validateRoster(snapshot) {
  if (!Number.isFinite(Date.parse(snapshot?.updatedAt)) || !Array.isArray(snapshot?.players) || !snapshot.players.length) {
    throw new Error('Invalid roster snapshot');
  }
  const ids = new Set();
  const players = snapshot.players.map(({ id, nickname, profile, position }) => {
    if (typeof id !== 'string' || !/^\d+$/.test(id) || ids.has(id) ||
        profile !== 'https://proclubs.ru/users/' + id ||
        typeof nickname !== 'string' || !nickname.trim() ||
        typeof position !== 'string' || !position.trim()) {
      throw new Error('Invalid profile in roster snapshot');
    }
    ids.add(id);
    return { id, nickname, profile, position };
  });
  return { updatedAt: snapshot.updatedAt, players };
}

async function previousRoster(siteUrl) {
  const url = new URL('roster.json', siteUrl);
  // Avoid reading a cached 404 or an older deployment just after publishing.
  url.searchParams.set('build', process.env.GITHUB_RUN_ID ?? String(Date.now()));
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Published roster returned HTTP ' + response.status);
  return validateRoster(await response.json());
}

export async function chooseRoster(seed, options = {}) {
  const { sync = false, siteUrl, obtainRoster = fetchRoster, obtainPrevious = previousRoster } = options;
  const bundled = validateRoster(seed);
  if (!sync) return bundled;
  const [current, previous] = await Promise.allSettled([
    obtainRoster(), siteUrl ? obtainPrevious(siteUrl) : null
  ]);
  if (current.status === 'rejected') {
    console.warn('Could not update the roster from ACF:', current.reason.message);
    if (previous.status === 'rejected') {
      throw new Error('The published roster is unavailable too. Retaining the existing deployment.', { cause: previous.reason });
    }
  }
  if (previous.status === 'rejected') console.warn('Could not load the published roster:', previous.reason.message);
  return [
    ...(current.status === 'fulfilled' ? [validateRoster(current.value)] : []),
    ...(previous.status === 'fulfilled' && previous.value ? [validateRoster(previous.value)] : []),
    bundled
  ].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];
}

export async function buildPages(options) {
  const seed = JSON.parse(await readFile(seedUrl, 'utf8'));
  const roster = await chooseRoster(seed, options);
  for (const file of PUBLIC_FILES) {
    const target = new URL(file, outputUrl);
    await mkdir(dirname(fileURLToPath(target)), { recursive: true });
    const source = file === 'roster.mjs' ? new URL('./roster-pages.mjs', import.meta.url) : new URL(file, publicUrl);
    await copyFile(source, target);
  }
  await writeFile(new URL('roster.json', outputUrl), JSON.stringify(roster, null, 2) + '\n');
  console.log('Pages build with ' + roster.players.length + ' players from ' + roster.updatedAt);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sync = process.argv.includes('--sync');
  await buildPages({ sync, siteUrl: process.env.PAGES_URL });
}
