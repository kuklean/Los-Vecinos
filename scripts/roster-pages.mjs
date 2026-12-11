export const LIVE_ROSTER = false;

export function requestRoster() {
  return fetch(new URL('./roster.json', import.meta.url), { cache: 'no-store' });
}
