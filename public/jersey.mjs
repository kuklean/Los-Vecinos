import { KITS } from './config.mjs';

// The complete jersey artwork supplied in kit-design/jersey.svg.
const artwork = `
  <!-- One jersey geometry, three configurable colours. No external assets. -->
  <defs>
    <path id="jersey-shape" d="M126 22 Q160 36 194 22 L215 30 Q244 36 261 57 L309 119 Q294 135 261 151 L233 120 Q231 154 232 186 L239 292 Q239 303 229 305 Q160 315 91 305 Q81 303 81 292 L88 186 Q89 154 87 120 L59 151 Q26 135 11 119 L59 57 Q76 36 105 30 Z"/>
    <clipPath id="jersey-clip"><use href="#jersey-shape" xlink:href="#jersey-shape"/></clipPath>
    <linearGradient id="body-light" x1="0" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox">
      <stop offset="0" stop-color="#000" stop-opacity=".24"/>
      <stop offset=".13" stop-color="#000" stop-opacity=".06"/>
      <stop offset=".32" stop-color="#fff" stop-opacity=".14"/>
      <stop offset=".49" stop-color="#fff" stop-opacity=".04"/>
      <stop offset=".68" stop-color="#fff" stop-opacity=".09"/>
      <stop offset=".87" stop-color="#000" stop-opacity=".09"/>
      <stop offset="1" stop-color="#000" stop-opacity=".27"/>
    </linearGradient>
    <linearGradient id="vertical-light" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#000" stop-opacity=".16"/>
      <stop offset=".17" stop-color="#fff" stop-opacity=".12"/>
      <stop offset=".48" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".8" stop-color="#000" stop-opacity=".025"/>
      <stop offset="1" stop-color="#000" stop-opacity=".23"/>
    </linearGradient>
    <linearGradient id="sleeve-left" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".14"/>
      <stop offset=".45" stop-color="#fff" stop-opacity=".04"/>
      <stop offset="1" stop-color="#000" stop-opacity=".30"/>
    </linearGradient>
    <linearGradient id="sleeve-right" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".17"/>
      <stop offset=".47" stop-color="#fff" stop-opacity=".015"/>
      <stop offset="1" stop-color="#000" stop-opacity=".27"/>
    </linearGradient>
    <linearGradient id="fold-dark" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity="0"/>
      <stop offset=".52" stop-color="#000" stop-opacity=".19"/>
      <stop offset="1" stop-color="#000" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="fold-light" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".48" stop-color="#fff" stop-opacity=".16"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="trim-light" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".30"/>
      <stop offset=".44" stop-color="#fff" stop-opacity=".025"/>
      <stop offset="1" stop-color="#000" stop-opacity=".26"/>
    </linearGradient>
    <pattern id="knit" patternUnits="userSpaceOnUse" width="3" height="4">
      <path d="M0 1 L3 1 M1.5 3 L2.5 3" fill="none" stroke="#fff" stroke-opacity=".10" stroke-width=".45"/>
      <path d="M0 2 L3 2" stroke="#000" stroke-opacity=".08" stroke-width=".4"/>
    </pattern>
    <path id="collar" d="M126 22 Q160 36 194 22 L204 26 Q194 44 160 45 Q126 44 116 26 Z"/>
    <path id="cuff-left" d="M11 119 L20 108 Q43 125 66 141 L59 151 Q32 139 11 119 Z"/>
    <path id="cuff-right" d="M309 119 L300 108 Q277 125 254 141 L261 151 Q288 139 309 119 Z"/>
  </defs>
  <!-- Change only the fill attribute of this group for the fabric colour. -->
  <g data-layer="fabric" fill="#C8102E">
    <use href="#jersey-shape" xlink:href="#jersey-shape"/>
  </g>
  <g data-layer="shading" clip-path="url(#jersey-clip)">
    <use href="#jersey-shape" xlink:href="#jersey-shape" fill="url(#body-light)"/>
    <use href="#jersey-shape" xlink:href="#jersey-shape" fill="url(#vertical-light)"/>
    <!-- Sleeve panels and shoulder drape -->
    <path d="M106 28 Q80 36 59 57 L11 119 Q34 138 59 151 L87 120 Q88 84 106 28 Z" fill="url(#sleeve-left)"/>
    <path d="M214 28 Q240 36 261 57 L309 119 Q286 138 261 151 L233 120 Q232 84 214 28 Z" fill="url(#sleeve-right)"/>
    <path d="M105 31 Q133 46 160 47 Q187 46 215 31 Q209 45 199 51 Q160 59 121 51 Z" fill="#000" opacity=".045"/>
    <path d="M108 31 Q125 55 116 77 Q105 100 91 121 Q96 86 108 31 Z" fill="url(#fold-light)"/>
    <path d="M212 31 Q195 55 204 77 Q215 100 229 121 Q224 86 212 31 Z" fill="url(#fold-dark)"/>
    <!-- Long, restrained fabric folds at the edges, clear central number area -->
    <path d="M87 112 Q105 137 103 176 Q98 230 106 284 L89 301 Q83 268 88 218 Q95 153 87 112 Z" fill="url(#fold-dark)"/>
    <path d="M106 129 Q118 174 113 218 Q110 263 120 298 L105 306 Q99 263 104 218 Q111 174 106 129 Z" fill="url(#fold-light)"/>
    <path d="M233 115 Q216 142 219 181 Q223 241 215 283 L232 301 Q238 260 232 215 Q225 155 233 115 Z" fill="url(#fold-dark)"/>
    <path d="M213 141 Q201 179 207 230 Q212 271 200 299 L214 307 Q221 259 216 221 Q208 181 213 141 Z" fill="url(#fold-light)"/>
    <path d="M83 287 Q116 300 135 296 Q158 292 174 296 Q205 301 237 287 L239 311 L81 311 Z" fill="#000" opacity=".085"/>
    <path d="M98 282 Q124 297 145 293 Q161 289 179 294 Q203 299 222 285 Q207 301 179 300 Q154 296 141 300 Q118 302 98 282 Z" fill="#fff" opacity=".06"/>
    <path d="M48 67 Q56 89 78 117 Q59 105 46 88 Z" fill="#000" opacity=".09"/>
    <path d="M272 67 Q264 89 242 117 Q261 105 274 88 Z" fill="#000" opacity=".09"/>
    <use href="#jersey-shape" xlink:href="#jersey-shape" fill="url(#knit)" opacity=".38"/>
    <!-- Subtle garment stitching; no cartoon outline -->
    <g fill="none" stroke-linecap="round">
      <path d="M106 31 Q87 64 87 120 M214 31 Q233 64 233 120" stroke="#000" stroke-opacity=".18" stroke-width="1.5"/>
      <path d="M108 32 Q90 66 90 116 M212 32 Q230 66 230 116" stroke="#fff" stroke-opacity=".16" stroke-width=".9"/>
      <path d="M90 297 Q160 308 230 297" stroke="#000" stroke-opacity=".22" stroke-width="1.6"/>
      <path d="M92 295 Q160 305 228 295" stroke="#fff" stroke-opacity=".13" stroke-width=".85"/>
    </g>
  </g>
  <!-- Change only the fill of this group for collar and cuffs. -->
  <g data-layer="trim" fill="#FFD700">
    <use href="#collar" xlink:href="#collar"/><use href="#cuff-left" xlink:href="#cuff-left"/><use href="#cuff-right" xlink:href="#cuff-right"/>
  </g>
  <g data-layer="trim-shading" fill="url(#trim-light)">
    <use href="#collar" xlink:href="#collar"/><use href="#cuff-left" xlink:href="#cuff-left"/><use href="#cuff-right" xlink:href="#cuff-right"/>
  </g>
  <path d="M120 28 Q160 44 200 28 M16 116 Q34 133 61 146 M304 116 Q286 133 259 146" fill="none" stroke="#fff" stroke-width=".8" stroke-opacity=".27"/>
  <!-- No number is baked into the artwork. Set textContent and fill on this node. -->
  <text data-layer="number" x="160" y="172" text-anchor="middle" dominant-baseline="central" font-family="'Arial Narrow', 'DejaVu Sans', Arial, sans-serif" font-size="105" font-weight="800" letter-spacing="-5" fill="#FFD700" stroke="#000" stroke-opacity=".14" stroke-width=".75" paint-order="stroke fill"></text>
`;

let instance = 0;

export function jersey(kit, number = '', frame = '') {
  const { fill, trim, ink } = KITS[kit];
  const colors = { fabric: fill, trim, number: ink };
  const digits = /^\d{1,2}$/.test(number) ? number : '';
  const scope = 'jersey-' + ++instance + '-';
  const layers = artwork
    .replace(/\b(id|(?:xlink:)?href)="(#?)([\w-]+)"/g, (_, attribute, hash, id) =>
      attribute + '="' + hash + scope + id + '"')
    .replace(/url\(#([\w-]+)\)/g, (_, id) => 'url(#' + scope + id + ')')
    .replace(/(data-layer="(fabric|trim|number)"[^>]*\bfill=")#[\da-f]+/gi, (_, start, layer) =>
      start + colors[layer])
    .replace(/(<text data-layer="number"[^>]*>)<\/text>/, (_, start) => start + digits + '</text>');
  return `<svg viewBox="0 0 320 330" xmlns:xlink="http://www.w3.org/1999/xlink" aria-hidden="true"${frame}>${layers}</svg>`;
}
