// Icônes SVG arrondies (trait), pour les quatre boutons et les fiches.
const W = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  bag: W('<path d="M4.5 9.5h15l-1.4 9.2a2 2 0 0 1-2 1.8H7.9a2 2 0 0 1-2-1.8z"/><path d="M8.5 9.5l2-5M15.5 9.5l-2-5M3 9.5h18M9 13.5v3.5M12 13.5v3.5M15 13.5v3.5"/>'),
  box: W('<rect x="3.5" y="8" width="17" height="12" rx="2.5"/><path d="M3.5 12.5h17M10 12.5v2h4v-2M7 8l2-4h6l2 4"/>'),
  coin: W('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.2"/><path d="M12 9.5v5"/>'),
  close: W('<path d="M6 6l12 12M18 6L6 18"/>'),
  hand: W('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4.5a1.5 1.5 0 0 1 3 0v6M14 10.5V6a1.5 1.5 0 0 1 3 0v7.5c0 3.6-2.4 6.5-6 6.5-2.6 0-4.1-1.3-5.4-3.4L3.8 13.4a1.5 1.5 0 0 1 2.5-1.6L8 14"/>'),
  sparkle: W('<path d="M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6-5.6-1.9 5.6-1.9z"/>'),
  heart: W('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>'),
  moon: W('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>'),
  up: W('<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.5L12 9l3.5 3.5M12 9v7"/>'),
  eye: W('<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  recycle: W('<path d="M7 19.5h10M9.5 4.5l-4 7h5M14.5 4.5l4 7h-5M5.5 11.5l3 8M18.5 11.5l-3 8"/>'),
  rollers: W('<circle cx="8" cy="13" r="4"/><circle cx="16" cy="13" r="4"/><path d="M5 4.5l4 4M19 4.5l-4 4"/>'),
  press: W('<path d="M4 3.5h16M12 3.5v6"/><rect x="6.5" y="9.5" width="11" height="3" rx="1"/><path d="M5 20.5h14M8 17.5h8"/>'),
  belt: W('<rect x="2.5" y="12" width="19" height="6" rx="3"/><circle cx="6" cy="15" r="1"/><circle cx="12" cy="15" r="1"/><circle cx="18" cy="15" r="1"/><rect x="7" y="6" width="6" height="5" rx="1"/>'),
  squeeze: W('<path d="M3.5 5v14M20.5 5v14M6 12h3M15 12h3M7.5 10.5L9 12l-1.5 1.5M16.5 10.5L15 12l1.5 1.5"/><rect x="10" y="8.5" width="4" height="7" rx="1"/>'),
  sew: W('<path d="M4 18.5h16M6 18.5V8.5a3 3 0 0 1 3-3h8a2 2 0 0 1 2 2v3h-6v8"/><path d="M15 10.5v4"/>'),
  screw: W('<path d="M14.5 3.5l6 6-3 3-6-6z"/><path d="M11.5 9.5l-7 7 3 3 7-7"/><path d="M6 15l3 3"/>'),
  comb: W('<rect x="3.5" y="5.5" width="17" height="4" rx="2"/><path d="M6 9.5v8M9 9.5v6M12 9.5v8M15 9.5v6M18 9.5v8"/>'),
  sound: W('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
};
