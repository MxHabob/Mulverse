export function createPreviewDataUri(
  background: string,
  accent: string,
): string {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700" role="img" aria-label="Universe preview">
      <defs>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="${background}" />
          <stop offset="100%" stop-color="${accent}" stop-opacity="0.8" />
        </linearGradient>
      </defs>
      <rect width="1200" height="700" fill="${background}"/>
      <circle cx="600" cy="350" r="235" fill="url(#g)" opacity="0.9"/>
      <circle cx="600" cy="350" r="130" fill="${background}" opacity="0.75"/>
      <path d="M260 500C360 440 470 405 600 405C730 405 840 440 940 500" fill="none" stroke="${accent}" stroke-width="22" stroke-linecap="round"/>
      <path d="M340 270L470 180L600 245L730 180L860 270" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="470" cy="255" r="32" fill="${accent}" opacity="0.9"/>
      <circle cx="730" cy="255" r="32" fill="${accent}" opacity="0.9"/>
    </svg>
  `;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
