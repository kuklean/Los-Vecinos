// Local transport. The Pages build replaces this module with the static transport.
export const LIVE_ROSTER = true;

export function requestRoster(refresh) {
  return fetch(refresh ? './api/roster/refresh' : './api/roster', refresh
    ? { method: 'POST', headers: { 'X-Lineup-Refresh': '1' } }
    : { cache: 'no-store' });
}
