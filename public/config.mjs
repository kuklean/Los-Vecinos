export const CLUB = 'Los Vecinos';
export const LOGO = new URL('./assets/los-vecinos.png', import.meta.url).href;
export const FIELD = { width: 740, height: 1110, left: 30, right: 710, top: 30, bottom: 1080 };
// Room for shirts and nameplates when a player's center is on a touchline.
export const FIELD_GUTTER = 32;
export const DEFAULT_FORMATION = '3-4-2-1';

const lines = {
  '3-4-2-1': ['ST', 'LAM RAM', 'LM LCM RCM RM', 'LCB CB RCB'],
  '3-4-1-2': ['LS RS', 'CAM', 'LM LCM RCM RM', 'LCB CB RCB'],
  '3-4-3': ['LW ST RW', 'LM LCM RCM RM', 'LCB CB RCB'],
  '3-5-2': ['LS RS', 'CAM', 'LM LDM RDM RM', 'LCB CB RCB'],
  '4-3-3': ['LW ST RW', 'LCM CM RCM', 'LB LCB RCB RB'],
  '4-2-3-1': ['ST', 'LAM CAM RAM', 'LDM RDM', 'LB LCB RCB RB'],
  '4-4-2': ['LS RS', 'LM LCM RCM RM', 'LB LCB RCB RB'],
  '4-1-4-1': ['ST', 'LM LCM RCM RM', 'CDM', 'LB LCB RCB RB'],
  '4-1-2-1-2': ['LS RS', 'CAM', 'LCM RCM', 'CDM', 'LB LCB RCB RB'],
  '4-2-2-2': ['LS RS', 'LAM RAM', 'LDM RDM', 'LB LCB RCB RB'],
  '4-3-2-1': ['ST', 'LAM RAM', 'LCM CM RCM', 'LB LCB RCB RB'],
  '5-3-2': ['LS RS', 'LCM CM RCM', 'LWB LCB CB RCB RWB'],
  '5-4-1': ['ST', 'LM LCM RCM RM', 'LWB LCB CB RCB RWB']
};
export const FORMATIONS = Object.fromEntries(Object.entries(lines).map(([name, rows]) => {
  const vertical = [null, null, null, [.13, .42, .72], [.12, .30, .52, .73], [.11, .25, .41, .57, .74]][rows.length];
  const slots = rows.flatMap((row, line) => {
    const roles = row.split(' ');
    let horizontal = [null, [.5], [.33, .67], [.20, .5, .80], [.14, .38, .62, .86], [.11, .30, .50, .70, .89]][roles.length];
    if (roles.length === 3 && !roles.includes('LW')) horizontal = [.25, .50, .75];
    return roles.map((role, i) => ({ key: role, role, x: horizontal[i], y: vertical[line], id: null }));
  });
  return [name, [...slots, { key: 'GK', role: 'GK', x: .5, y: .90, id: null }]];
}));

export const KITS = {
  red: { fill: '#C8102E', trim: '#FFD700', ink: '#FFD700' },
  yellow: { fill: '#FFD700', trim: '#C8102E', ink: '#C8102E' },
  black: { fill: '#171717', trim: '#FFD700', ink: '#FFD700' },
  white: { fill: '#FFFFFF', trim: '#171717', ink: '#171717' }
};

export const THEMES = {
  realistic: 'assets/pitches/realistic.svg',
  stadium: 'assets/pitches/stadium.svg',
  club: 'assets/pitches/club.svg',
  tactical: 'assets/pitches/tactical.svg'
};
export const pitchImageUrl = (theme) => new URL(THEMES[theme], import.meta.url).href;
