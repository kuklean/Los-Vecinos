import { FIELD } from './config.mjs';
import { jersey } from './jersey.mjs';

export const escape = (value) => String(value).replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const clamp = (value) => Math.max(0, Math.min(1, value));
const { left, right, top, bottom } = FIELD;
export const fieldCoords = ({ x, y }) => [left + x * (right - left), top + y * (bottom - top)];
export const normalizedCoords = ({ x, y }) => ({ x: clamp((x - left) / (right - left)), y: clamp((y - top) / (bottom - top)) });
const measure = document.createElement('canvas').getContext('2d');

export function kitIcon(kit) {
  return jersey(kit);
}

export function playerToken(spot, player, settings, editor = false, selected = false) {
  const [x, y] = fieldCoords(spot);
  const { key, role } = spot;
  const position = `transform="translate(${x} ${y})"`;
  const label = player?.nickname ?? role;
  const control = editor ? `data-spot="${escape(key)}" role="button" tabindex="0" aria-label="${escape(label)}" class="token${selected ? ' token-selected' : ''}"` : '';
  if (!player) {
    if (!editor) return '';
    return `<g ${position} ${control}>
      <circle class="slot-outline" r="24" stroke="#d3edd4" stroke-opacity=".65" stroke-dasharray="3 4" stroke-width="1.5" fill="#0d211a" fill-opacity=".75"/>
      <path d="M-6 0h12M0-6v12" stroke="#d7ebd4" stroke-width="1.7" stroke-linecap="round"/>
      <text x="0" y="41" text-anchor="middle" fill="#edfaeb" font-family="Arial, sans-serif" font-size="13" font-weight="700">${escape(role)}</text>
    </g>`;
  }
  const kit = role === 'GK' ? settings.keeper : settings.kit;
  measure.font = 'bold 17px Arial';
  const textWidth = measure.measureText(label).width;
  const labelWidth = Math.max(42, Math.min(120, textWidth + 16));
  const squeeze = textWidth + 16 > labelWidth ? `textLength="${labelWidth - 15}" lengthAdjust="spacingAndGlyphs"` : '';
  return `<g ${position} ${control}>
    <rect class="token-halo" x="-47" y="-51" width="94" height="111" rx="12" fill="none" stroke="${selected ? '#f0c76c' : 'transparent'}" stroke-width="2"/>
    <path d="M-21 30q21-9 42 0l8 7h-58z" fill="#070f0b" opacity=".38"/>
    ${jersey(kit, settings.numbers[player.id], ' x="-48" y="-53" width="96" height="88"')}
    <rect x="${-labelWidth / 2}" y="36" width="${labelWidth}" height="23" rx="5" fill="#101813" fill-opacity=".96"/>
    <text x="0" y="53" text-anchor="middle" fill="#fffaf0" ${squeeze} font-family="Arial, sans-serif" font-size="17" font-weight="bold">${escape(label)}</text>
  </g>`;
}
