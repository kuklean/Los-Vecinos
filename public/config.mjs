export const CLUB = 'Los Vecinos';
export const LOGO = new URL('./assets/los-vecinos.png', import.meta.url).href;
export const FIELD = { width: 600, height: 850, left: 65, right: 535, top: 55, bottom: 785 };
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
  red: { fill: '#c52d39', trim: '#ffdc62', ink: '#ffdf69' },
  yellow: { fill: '#f1c749', trim: '#a21e2c', ink: '#8b1724' },
  black: { fill: '#191c20', trim: '#f2c84e', ink: '#ffe47e' },
  white: { fill: '#f5f2e9', trim: '#121317', ink: '#131418' }
};

export const THEMES = {
  grass: { a: '#254735', b: '#102819', stripe: '#d4dab9', alpha: .084, line: '#d0e4cb', grain: true },
  classic: { a: '#396d41', b: '#235339', stripe: '#9bd66f', alpha: .16, line: '#eff4d7' },
  dark: { a: '#252c36', b: '#11161c', stripe: '#a6b6cf', alpha: .06, line: '#bfc8d5' },
  tactics: { a: '#2a2a25', b: '#20211d', stripe: '#b0aa84', alpha: 0, line: '#c8b981', grid: true }
};
