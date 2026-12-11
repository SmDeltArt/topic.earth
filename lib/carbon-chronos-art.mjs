export const CLOCK_GEOMETRY = Object.freeze({ size: 1254, cx: 622, cy: 543 });
export const CLOCK_MASTER_IMAGE = '/assets/topics/carbon-history/chronos/carbon-clock-original.png';
export const CLOCK_IMAGE = '/assets/topics/carbon-history/chronos/carbon-clock-web-v001.webp';

// Original PNG is never altered. Small SVG retouch regions cover its baked-in
// 10:10 hands; independent vector hands are driven exclusively by the model.
// V001 retouch is reviewable and can be replaced by an original hand-free plate.
export function clockSvg(state, { image = CLOCK_IMAGE, reducedMotion = false } = {}) {
  const minute = state?.minuteAngle ?? -108, hour = state?.hourAngle ?? -9;
  const elapsed = state?.rotation ?? 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1254 1254" role="img" aria-label="Carbon History symbolic clock">
    <defs>
      <linearGradient id="chronos-bronze" x1="0" x2="1"><stop stop-color="#b9691b"/><stop offset=".48" stop-color="#ffe3a0"/><stop offset="1" stop-color="#f6a82f"/></linearGradient>
      <linearGradient id="chronos-glass" x1="0" x2=".5" y1="0" y2="1"><stop stop-color="#333740"/><stop offset="1" stop-color="#372c2d"/></linearGradient>
      <filter id="chronos-soft"><feGaussianBlur stdDeviation="2"/></filter>
      <mask id="chronos-retouch-hour" maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254"><rect width="1254" height="1254" fill="black"/><path d="M622 543L437 426" fill="none" stroke="white" stroke-width="43" stroke-linecap="round" filter="url(#chronos-soft)"/></mask>
      <mask id="chronos-retouch-minute" maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254"><rect width="1254" height="1254" fill="black"/><path d="M622 543L848 389" fill="none" stroke="white" stroke-width="35" stroke-linecap="round" filter="url(#chronos-soft)"/></mask>
    </defs>
    <image href="${image}" x="0" y="0" width="1254" height="1254"/>
    <image href="${image}" x="30" y="-45" width="1254" height="1254" mask="url(#chronos-retouch-hour)"/>
    <image href="${image}" x="30" y="45" width="1254" height="1254" mask="url(#chronos-retouch-minute)"/>
    <g transform="translate(622 543)">
      <g data-chronos-elapsed="" transform="rotate(${elapsed})"${reducedMotion ? ' visibility="hidden"' : ''}><path d="M0 -302L-6 -283L6 -283Z" fill="#f6c85f"/><path d="M0 -283V-245" stroke="#f6c85f" stroke-width="4" opacity=".8"/></g>
      <g data-chronos-hour="" transform="rotate(${hour})"><path d="M-9 22L-13 -110L0 -189L13 -110L9 22Z" fill="url(#chronos-bronze)" stroke="#ffe0a0" stroke-width="3"/></g>
      <g data-chronos-minute="" transform="rotate(${minute})"><path d="M-6 28L-9 -190L0 -280L9 -190L6 28Z" fill="url(#chronos-bronze)" stroke="#ffe0a0" stroke-width="3"/></g>
      <circle r="31" fill="#9d5216" stroke="#f6b444" stroke-width="5"/><circle r="21" fill="url(#chronos-bronze)"/>
    </g>
  </svg>`;
}

export function updateClockSvg(svg, state, reducedMotion = false) {
  if (!svg || !state) return;
  const elapsed = svg.querySelector('[data-chronos-elapsed]');
  elapsed?.setAttribute('transform', `rotate(${state.rotation})`);
  elapsed?.setAttribute('visibility', reducedMotion ? 'hidden' : 'visible');
  svg.querySelector('[data-chronos-minute]')?.setAttribute('transform', `rotate(${state.minuteAngle})`);
  svg.querySelector('[data-chronos-hour]')?.setAttribute('transform', `rotate(${state.hourAngle})`);
}
