import { CLUB, FIELD, LOGO } from './config.mjs';
import { escape, fieldBase, playerToken } from './graphics.mjs';

function image(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

export async function exportLineup(state, players, formationName, height) {
  if (![1350, 1920].includes(height)) throw new Error('Unsupported export size');
  const width = 1080;
  const boardWidth = 920;
  const boardHeight = boardWidth * FIELD.height / FIELD.width;
  const isStory = height === 1920;
  const boardTop = isStory ? 340 : 178;
  const logoSize = isStory ? 145 : 97;
  const logoTop = isStory ? 135 : 42;
  const logoLeft = isStory ? 275 : 317;
  // The short format uses a smaller pitch to preserve its aspect ratio.
  const scale = Math.min(boardWidth / FIELD.width, (height - boardTop - 46) / FIELD.height);
  const pitchWidth = FIELD.width * scale;
  const pitchHeight = Math.min(boardHeight, FIELD.height * scale);
  const x = (width - pitchWidth) / 2;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="poster-tone" x2="1" y2="1"><stop stop-color="#1e1d18"/><stop offset="1" stop-color="#0d0e0e"/></linearGradient></defs>
    <rect width="1080" height="${height}" fill="url(#poster-tone)"/>
    <path d="M60 32H1020M60 ${height - 32}H1020" fill="none" stroke="#917440" stroke-width="2"/>
    <g font-family="Arial, sans-serif" text-anchor="middle">
      <text x="612" y="${logoTop + logoSize * .55}" fill="#fff4df" font-size="51" font-weight="800">${CLUB}</text>
      <text x="612" y="${logoTop + logoSize * .87}" fill="#ecc77e" font-size="27" font-weight="700">${escape(formationName)}</text>
    </g>
    <rect x="${x - 2}" y="${boardTop - 2}" width="${pitchWidth + 4}" height="${pitchHeight + 4}" rx="4" fill="#8b7449"/>
    <g transform="translate(${x} ${boardTop}) scale(${scale})">${fieldBase(state.theme)}
      ${state.spots.filter((spot) => players.has(spot.id)).map((spot) => playerToken(spot, players.get(spot.id), state)).join('')}
    </g>
  </svg>`;

  const svgUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const [poster, logo] = await Promise.all([image(svgUrl), image(LOGO)]);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(poster, 0, 0);
    const ratio = Math.min(logoSize / logo.naturalWidth, logoSize / logo.naturalHeight);
    const logoWidth = logo.naturalWidth * ratio;
    const logoHeight = logo.naturalHeight * ratio;
    ctx.drawImage(logo, logoLeft + (logoSize - logoWidth) / 2, logoTop + (logoSize - logoHeight) / 2, logoWidth, logoHeight);
    const png = await new Promise((resolve, reject) => canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error('Canvas returned no PNG')), 'image/png'));
    const url = URL.createObjectURL(png);
    const link = document.createElement('a');
    link.href = url;
    link.download = `los-vecinos-${state.formation}-1080x${height}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
