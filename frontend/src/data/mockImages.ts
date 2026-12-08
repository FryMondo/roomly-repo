function encodeSvg(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function createEditorialSceneUrl(options: {
  title: string;
  subtitle: string;
  accent: string;
  bgStart: string;
  bgEnd: string;
}): string {
  const title = escapeXml(options.title);
  const subtitle = escapeXml(options.subtitle);
  const { accent, bgStart, bgEnd } = options;
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" role="img" aria-label="${title}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgStart}" />
      <stop offset="100%" stop-color="${bgEnd}" />
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.06" />
    </linearGradient>
  </defs>
  <rect width="960" height="600" fill="url(#sky)" />
  <circle cx="790" cy="120" r="88" fill="${accent}" opacity="0.22" />
  <path d="M0 440 Q260 360 520 420 T960 390 L960 600 L0 600 Z" fill="#0f172a" opacity="0.16" />
  <rect x="110" y="150" width="440" height="330" rx="18" fill="#ffffff" opacity="0.14" stroke="#ffffff" stroke-opacity="0.28" />
  <rect x="150" y="196" width="160" height="108" rx="10" fill="url(#glass)" />
  <rect x="342" y="196" width="168" height="108" rx="10" fill="url(#glass)" />
  <rect x="150" y="330" width="360" height="110" rx="12" fill="url(#glass)" />
  <rect x="590" y="210" width="240" height="270" rx="16" fill="${accent}" opacity="0.28" />
  <rect x="64" y="476" width="832" height="68" rx="12" fill="#0b1312" opacity="0.52" />
  <text x="92" y="512" fill="#ffffff" font-family="Segoe UI, Inter, sans-serif" font-size="24" font-weight="600">${title}</text>
  <text x="92" y="534" fill="#d9ece9" font-family="Segoe UI, Inter, sans-serif" font-size="15">${subtitle}</text>
</svg>`.trim();

  return encodeSvg(svg);
}

export function createFallbackImageUrl(title: string, subtitle = 'Roomly'): string {
  return createEditorialSceneUrl({
    title: title.trim() || 'Roomly',
    subtitle,
    accent: '#2dd4bf',
    bgStart: '#134e4a',
    bgEnd: '#0f172a',
  });
}
