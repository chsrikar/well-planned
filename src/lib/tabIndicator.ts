const DEFAULT_FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#F7F4EE" stroke="#5E8C6A" stroke-width="2.5"/><circle cx="16" cy="16" r="6" fill="#5E8C6A"/></svg>`;

function buildProgressFaviconSvg(progressPct: number, color: string): string {
  const clamped = Math.min(99.9, Math.max(0, progressPct));
  const r = 11;
  const c = 2 * Math.PI * r;
  const dash = (clamped / 100) * c;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
    <circle cx="16" cy="16" r="14" fill="#F7F4EE"/>
    <circle cx="16" cy="16" r="${r}" fill="none" stroke="#E8E2D6" stroke-width="4"/>
    <circle cx="16" cy="16" r="${r}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${dash.toFixed(
      1,
    )} ${c.toFixed(1)}" transform="rotate(-90 16 16)"/>
  </svg>`;
}

function setFaviconHref(svg: string): void {
  if (typeof document === 'undefined') return;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.type = 'image/svg+xml';
  link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function updateTabIndicator(opts: {
  active: boolean;
  title?: string;
  remainingText?: string;
  progressPct?: number;
  accentHex?: string;
}): void {
  if (typeof document === 'undefined') return;

  if (!opts.active || !opts.title) {
    document.title = 'Burrow — Calm Daily Planner';
    setFaviconHref(DEFAULT_FAVICON_SVG);
    return;
  }

  document.title = opts.remainingText
    ? `${opts.title} · ${opts.remainingText} left`
    : `${opts.title} — Burrow`;

  setFaviconHref(
    buildProgressFaviconSvg(opts.progressPct ?? 0, opts.accentHex ?? '#5E8C6A'),
  );
}
