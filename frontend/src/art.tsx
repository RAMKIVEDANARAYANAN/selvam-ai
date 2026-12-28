/** The app's own pictures, drawn like the gold and silver ones: flat colour, a dark outline, a little movement.
 *  Ask for one by name, by the emoji it replaces, or by the line-icon name the design system uses. */
import "./art.css";

// Classes: g green, e emerald, y gold, t pale green, w white, r red, b blue, s skin, l outline only, ly gold line.
// Movement classes: pop, sway, spin, twinkle, pulse, bob, nudge.
const DRAW: Record<string, string> = {
  cart: '<g class="nudge"><path class="l" d="M4 8h7l5 22h21l5-16H13"/><path class="y" d="M17 17h21l-3 10H19z"/><circle class="e" cx="19" cy="39" r="4"/><circle class="e" cx="34" cy="39" r="4"/></g>',
  food: '<path class="l sway" d="M18 14c-4-4 3-5 0-9M28 14c-4-4 3-5 0-9"/><path class="y" d="M7 24c2-12 32-12 34 0z"/><path class="g" d="M4 24h40c-2 10-10 17-20 17S6 34 4 24z"/>',
  bag: '<path class="g" d="M9 16h30l3 27H6z"/><path class="l" d="M17 20v-7a7 7 0 0 1 14 0v7"/><circle class="y pulse" cx="24" cy="31" r="6"/>',
  fuel: '<rect class="g" x="8" y="7" width="22" height="35" rx="3"/><rect class="w" x="12" y="12" width="14" height="10" rx="2"/><path class="l" d="M30 20h4a3 3 0 0 1 3 3v11a3 3 0 0 0 6 0V16l-6-7"/><path class="y bob" d="M19 26c6 7 6 11 0 11s-6-4 0-11z"/><path class="l" d="M5 42h28"/>',
  home: '<path class="w" d="M10 22v20h28V22"/><path class="g" d="M4 24L24 6l20 18z"/><rect class="e" x="20" y="28" width="9" height="14" rx="1"/><circle class="y twinkle" cx="39" cy="9" r="5"/>',
  phone: '<g class="sway"><rect class="e" x="13" y="4" width="22" height="40" rx="5"/><rect class="t" x="16" y="10" width="16" height="26" rx="2"/><circle class="y" cx="24" cy="40" r="2"/><path class="ly pulse" d="M20 23l3 3 6-7"/></g>',
  sprout: '<path class="y" d="M13 33h22l-3 11H16z"/><g class="sway"><path class="l" d="M24 33V18"/><path class="g" d="M24 24C11 24 9 12 9 12s14-3 15 12zM24 19C36 19 39 7 39 7s-15-3-15 12z"/></g>',
  pot: '<path class="y" d="M14 30h20l-3 14H17z"/><g class="sway"><path class="l" d="M24 30V14"/><path class="g" d="M24 22C12 24 8 13 8 13s13-4 16 9zM24 20c12 2 16-9 16-9s-13-4-16 9zM24 15c-7-4 0-12 0-12s7 8 0 12z"/></g>',
  tree: '<path class="e" d="M21 28h6v15h-6z"/><g class="sway"><circle class="g" cx="24" cy="17" r="14"/><circle class="y twinkle" cx="18" cy="13" r="3"/><circle class="y twinkle" cx="30" cy="20" r="3"/></g><path class="l" d="M10 43h28"/>',
  bank: '<path class="e" d="M5 17L24 5l19 12z"/><path class="t" d="M10 20h6v17h-6zM21 20h6v17h-6zM32 20h6v17h-6z"/><rect class="g" x="5" y="38" width="38" height="6" rx="2"/><circle class="y pulse" cx="24" cy="12" r="3"/>',
  film: '<rect class="e" x="6" y="18" width="36" height="24" rx="3"/><path class="y sway" d="M6 17l34-10 2 7-34 10z"/><path class="w pulse" d="M20 24l12 6-12 6z"/>',
  pill: '<g class="sway"><g transform="rotate(-40 24 24)"><rect class="w" x="6" y="16" width="36" height="16" rx="8"/><path class="r" d="M24 16H14a8 8 0 0 0 0 16h10z"/></g></g><path class="l twinkle" d="M37 34v8M33 38h8"/>',
  cap: '<path class="e" d="M3 18L24 8l21 10-21 10z"/><path class="g" d="M12 23v11c6 7 18 7 24 0V23l-12 6z"/><g class="sway"><path class="ly" d="M40 21v13"/><circle class="y" cx="40" cy="37" r="3"/></g>',
  money: '<g class="bob"><rect class="g" x="5" y="13" width="38" height="23" rx="4"/><circle class="y" cx="24" cy="24.5" r="7"/><path class="l" d="M10 18h3M35 31h3"/></g>',
  moneybag: '<path class="e" d="M18 6h12l-4 9h-4z"/><path class="y" d="M19 15h10c8 6 13 13 13 20 0 6-5 9-18 9S6 41 6 35c0-7 5-14 13-20z"/><path class="l pulse" d="M18 25h12M18 30h12M20 25c9 0 9 10 0 10l8 6"/>',
  coin: '<g class="spin"><circle class="y" cx="24" cy="24" r="17"/><circle class="l" cx="24" cy="24" r="11"/><path class="l" d="M19 19h10M19 23h10M21 19c7 0 7 9-1 9l7 5"/></g>',
  ring: '<g class="sway"><circle class="r" cx="24" cy="24" r="19"/><circle class="w" cx="24" cy="24" r="9"/><path class="l" d="M11 11l7 7M37 11l-7 7M11 37l7-7M37 37l-7-7"/></g>',
  plane: '<path class="ly pulse" d="M4 40h10M9 34h9"/><g class="nudge"><path class="g" d="M44 6L6 21l14 6 5 15z"/><path class="t" d="M44 6L20 27l2 11 4-8z"/></g>',
  sunrise: '<g class="pulse"><path class="y" d="M12 34a12 12 0 0 1 24 0z"/><path class="ly" d="M24 16v-7M11 21l-5-4M37 21l5-4"/></g><path class="l" d="M3 34h42M10 40h28"/>',
  car: '<g class="nudge"><path class="g" d="M5 32v-8l6-2 5-10h17l6 10 5 3v7z"/><path class="t" d="M18 15h6v7h-10zM28 15h4l4 7h-8z"/><circle class="e" cx="15" cy="34" r="6"/><circle class="e" cx="34" cy="34" r="6"/><circle class="w" cx="15" cy="34" r="2"/><circle class="w" cx="34" cy="34" r="2"/></g>',
  wedding: '<circle class="ly" cx="18" cy="29" r="12"/><circle class="ly" cx="30" cy="29" r="12"/><path class="t twinkle" d="M24 4l6 6-6 7-6-7z"/>',
  target: '<circle class="t" cx="22" cy="26" r="18"/><circle class="g" cx="22" cy="26" r="11"/><circle class="y" cx="22" cy="26" r="4"/><g class="nudge"><path class="l" d="M22 26L40 8"/><path class="r" d="M36 5v7h7l-4 4h-7v-7z"/></g>',
  bulb: '<path class="ly twinkle" d="M24 2v4M6 20H2M46 20h-4M10 6l3 3M38 6l-3 3"/><path class="y pulse" d="M24 9c-8 0-13 6-13 13 0 6 6 8 6 14h14c0-6 6-8 6-14 0-7-5-13-13-13z"/><path class="e" d="M17 36h14v4H17zM20 41h8v3h-8z"/>',
  thumb: '<g class="pop"><rect class="e" x="6" y="22" width="8" height="20" rx="2"/><path class="s" d="M14 23l9-17c6 0 6 6 4 12h13c4 1 4 6 1 8 2 2 1 6-2 7 1 3-1 5-3 5 0 3-2 4-5 4H21l-7-3z"/></g>',
  run: '<g class="nudge"><circle class="s" cx="30" cy="8" r="5"/><path class="l thick" d="M28 16l-9 12 9 5-4 11M19 28l-10 8M26 18l11 7 6-3M25 18l-11 1-4 7"/></g>',
  trophy: '<path class="l" d="M14 11H6c0 9 4 12 10 12M34 11h8c0 9-4 12-10 12"/><g class="pop"><path class="y" d="M13 6h22v11c0 8-5 13-11 13s-11-5-11-13z"/><path class="w twinkle" d="M24 11l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z"/></g><path class="e" d="M21 30h6v8h-6zM14 38h20v6H14z"/>',
  bill: '<path class="w" d="M10 4h28v40l-5-3-4 3-5-3-5 3-4-3-5 3z"/><path class="l" d="M16 14h16M16 21h16M16 28h8"/><circle class="y pulse" cx="34" cy="31" r="7"/>',
  piggy: '<g class="pop"><path class="y" d="M17 11c4 0 6 3 6 3 12-2 20 5 20 14 0 4-2 7-5 9v6h-7v-4H20v4h-7v-7c-3-2-4-4-5-6H4V20h5c1-3 3-5 5-6l-2-6z"/><circle class="e" cx="16" cy="23" r="2"/><path class="l" d="M25 20h9"/></g><circle class="g coin-in" cx="30" cy="8" r="5"/>',
  jar: '<rect class="e" x="13" y="5" width="22" height="7" rx="2"/><path class="t" d="M14 12c-4 4-6 6-6 10v17c0 3 2 5 5 5h22c3 0 5-2 5-5V22c0-4-2-6-6-10z"/><g class="bob"><circle class="y" cx="18" cy="36" r="5"/><circle class="y" cx="29" cy="37" r="5"/><circle class="y" cx="25" cy="28" r="5"/></g>',
  flame: '<g class="pulse"><path class="r" d="M25 3c2 11 16 13 14 27-1 9-7 14-15 14S9 38 9 29c0-6 3-10 6-13 0 5 2 7 4 8-1-9 2-16 6-21z"/><path class="y" d="M24 23c7 7 9 10 8 14-1 4-4 6-8 6s-8-2-8-7c0-4 4-7 8-13z"/></g>',
  party: '<path class="y" d="M5 44l10-28 18 18z"/><path class="l" d="M11 27l11 11"/><g class="pop"><path class="l" d="M25 16c2-8 9-4 10-12M32 24c6-4 7 2 13-1"/><circle class="g" cx="24" cy="8" r="3"/><circle class="r" cx="40" cy="15" r="3"/><circle class="b" cx="40" cy="34" r="3"/></g>',
  chat: '<g class="pop"><path class="g" d="M5 9h38v25H22l-11 9v-9H5z"/><circle class="w" cx="15" cy="21.5" r="3"/><circle class="y" cx="24" cy="21.5" r="3"/><circle class="w" cx="33" cy="21.5" r="3"/></g>',
  eyes: '<circle class="w" cx="14" cy="24" r="11"/><circle class="w" cx="34" cy="24" r="11"/><g class="nudge"><circle class="e" cx="17" cy="25" r="5"/><circle class="e" cx="37" cy="25" r="5"/></g>',
  eye: '<path class="w" d="M3 24c10-17 32-17 42 0-10 17-32 17-42 0z"/><circle class="g pulse" cx="24" cy="24" r="8"/><circle class="e" cx="24" cy="24" r="3"/>',
  road: '<path class="e" d="M17 5h14l11 39H6z"/><path class="ly pulse" d="M24 9v7M24 21v8M24 34v8"/><circle class="g" cx="7" cy="14" r="5"/><circle class="y" cx="41" cy="12" r="5"/>',
  card: '<g class="sway"><rect class="g" x="4" y="11" width="40" height="27" rx="4"/><path class="e" d="M4 17h40v6H4z"/><rect class="y" x="9" y="28" width="9" height="6" rx="1"/><path class="l" d="M25 31h14"/></g>',
  backpack: '<path class="l" d="M18 11V8a6 6 0 0 1 12 0v3"/><path class="g" d="M10 20c0-13 28-13 28 0v23H10z"/><path class="y pop" d="M16 27h16v12H16z"/><path class="l" d="M16 32h16"/>',
  check: '<circle class="g" cx="24" cy="24" r="19"/><path class="lw draw" pathLength="100" d="M14 25l7 7 14-16"/>',
  heart: '<g class="pulse"><path class="r" d="M24 42C10 33 5 25 5 18c0-6 4-10 10-10 4 0 7 2 9 6 2-4 5-6 9-6 6 0 10 4 10 10 0 7-5 15-19 24z"/><path class="lw" d="M12 17c1-3 3-4 5-4"/></g>',
  book: '<path class="g" d="M8 7c8-3 14 0 16 3 2-3 8-6 16-3v32c-8-3-14 0-16 3-2-3-8-6-16-3z"/><path class="l" d="M24 10v32"/><path class="ly pulse" d="M13 16h6M13 23h6M29 16h6M29 23h6"/>',
  lock: '<path class="l thick" d="M15 22v-6a9 9 0 0 1 18 0v6"/><rect class="y" x="9" y="21" width="30" height="23" rx="4"/><circle class="e" cx="24" cy="30" r="3"/><path class="l" d="M24 33v5"/>',
  scale: '<path class="l" d="M24 8v34M14 43h20"/><g class="sway"><path class="l" d="M8 13h32M8 13l-5 13M8 13l5 13M40 13l-5 13M40 13l5 13"/><path class="y" d="M2 26h12c0 7-12 7-12 0z"/><path class="g" d="M34 26h12c0 7-12 7-12 0z"/></g><circle class="y" cx="24" cy="9" r="4"/>',
  camera: '<path class="g" d="M5 14h9l4-6h12l4 6h9v27H5z"/><circle class="w" cx="24" cy="27" r="10"/><circle class="e" cx="24" cy="27" r="5"/><circle class="y twinkle" cx="37" cy="20" r="3"/>',
  search: '<g class="nudge"><path class="l thick" d="M31 31l12 12"/><circle class="t" cx="20" cy="20" r="15"/><path class="ly" d="M12 18c1-4 4-7 8-7"/></g>',
  folder: '<path class="y" d="M5 9h14l5 6h19v27H5z"/><path class="w pop" d="M11 12h24v18H11z"/><path class="g" d="M3 22h42l-4 20H7z"/>',
  point: '<g class="nudge"><rect class="e" x="4" y="18" width="9" height="18" rx="2"/><path class="s" d="M13 19h29c5 0 5 8 0 8H28c5 0 4 6 0 6 3 1 2 6-2 6 2 2 0 5-3 5H13z"/></g>',
  muscle: '<g class="pop"><path class="s" d="M6 41V26l8-20h11l-2 8h-7l-1 13c5-7 17-9 23-3 5 5 4 17-4 20-7 2-16-1-28-3z"/></g>',
  mic: '<rect class="g" x="16" y="4" width="16" height="25" rx="8"/><path class="l" d="M10 22c0 19 28 19 28 0M24 36v7M16 44h16"/><path class="ly pulse" d="M6 10v8M42 10v8"/>',
  beach: '<circle class="y pulse" cx="38" cy="10" r="6"/><path class="l" d="M22 16l6 25"/><g class="sway"><path class="r" d="M4 20c2-14 27-20 35-6z"/></g><path class="y" d="M4 44c8-8 32-8 40 0z"/>',
  motorbike: '<g class="nudge"><circle class="e" cx="11" cy="34" r="8"/><circle class="e" cx="37" cy="34" r="8"/><circle class="w" cx="11" cy="34" r="3"/><circle class="w" cx="37" cy="34" r="3"/><path class="g" d="M11 30l8-12h11l7 16H22z"/><path class="l" d="M30 18l-3-7h7M16 18h-7"/></g>',
  headphones: '<path class="l thick" d="M9 30V23a15 15 0 0 1 30 0v7"/><g class="pulse"><rect class="g" x="5" y="28" width="11" height="15" rx="4"/><rect class="g" x="32" y="28" width="11" height="15" rx="4"/></g><path class="ly twinkle" d="M22 30v8M27 27v14"/>',
  game: '<g class="sway"><path class="g" d="M13 13h22c8 0 11 24 5 26-5 2-7-7-11-7H19c-4 0-6 9-11 7-6-2-3-26 5-26z"/><path class="lw" d="M15 19v8M11 23h8"/><circle class="y" cx="33" cy="20" r="3"/><circle class="r" cx="37" cy="26" r="3"/></g>',
  shoe: '<path class="ly pulse" d="M3 20h8M2 27h7"/><g class="pop"><path class="g" d="M13 14l9 1 6 10c10 2 17 5 17 11H8c0-9 2-17 5-22z"/><path class="w" d="M8 36h37v5H8z"/><path class="lw" d="M23 24l-6 3M27 28l-6 3"/></g>',
  laptop: '<rect class="e" x="9" y="8" width="30" height="24" rx="3"/><rect class="t" x="13" y="12" width="22" height="16"/><path class="ly draw" pathLength="100" d="M15 24l6-6 5 4 7-8"/><path class="g" d="M3 36h42l-3 6H6z"/>',
  face: '<circle class="s" cx="24" cy="26" r="17"/><path class="e" d="M7 24C6 2 42 2 41 24c-8-1-14-5-17-10-3 6-10 10-17 10z"/><circle class="e" cx="18" cy="28" r="2"/><circle class="e" cx="30" cy="28" r="2"/><path class="l pulse" d="M18 34c3 4 9 4 12 0"/>',
  "face-partner": '<path class="e" d="M9 44C2 22 9 4 24 4s22 18 15 40z"/><circle class="s" cx="24" cy="25" r="14"/><circle class="e" cx="19" cy="25" r="2"/><circle class="e" cx="29" cy="25" r="2"/><path class="l pulse" d="M18 31c3 4 9 4 12 0"/><circle class="y" cx="11" cy="31" r="3"/><circle class="y" cx="37" cy="31" r="3"/>',
  "face-parent": '<circle class="w" cx="24" cy="10" r="8"/><circle class="w" cx="24" cy="24" r="18"/><circle class="s" cx="24" cy="28" r="14"/><circle class="l" cx="18" cy="27" r="4"/><circle class="l" cx="30" cy="27" r="4"/><path class="l" d="M22 27h4"/><path class="l pulse" d="M19 35c3 3 7 3 10 0"/>',
  wow: '<g class="pop"><circle class="y" cx="24" cy="24" r="19"/><circle class="e" cx="17" cy="19" r="3"/><circle class="e" cx="31" cy="19" r="3"/><ellipse class="e" cx="24" cy="32" rx="6" ry="7"/></g>',
  baby: '<circle class="s" cx="24" cy="26" r="17"/><path class="l sway" d="M24 9c-6-5 4-9 4-3"/><circle class="e" cx="18" cy="25" r="2"/><circle class="e" cx="30" cy="25" r="2"/><circle class="r pulse" cx="24" cy="34" r="4"/>',
  briefcase: '<path class="l" d="M17 14V8h14v6"/><rect class="g" x="5" y="14" width="38" height="28" rx="4"/><path class="e" d="M5 24h38v4H5z"/><rect class="y pulse" x="20" y="22" width="8" height="8" rx="1"/>',
  up: '<path class="t" d="M8 30h7v12H8zM20 23h7v19h-7zM32 15h7v27h-7z"/><path class="l draw" pathLength="100" d="M5 27l13-11 8 6L42 7"/><path class="l" d="M32 6h11v11"/><path class="l" d="M4 43h40"/>',
  down: '<path class="t" d="M8 13h7v29H8zM20 22h7v20h-7zM32 31h7v11h-7z"/><path class="lr draw" pathLength="100" d="M5 8l13 12 8-4 16 13"/><path class="lr" d="M32 30h11V19"/><path class="l" d="M4 43h40"/>',
  stop: '<g class="pulse"><path class="r" d="M15 4h18l11 11v18L33 44H15L4 33V15z"/><path class="lw thick" d="M14 24h20"/></g>',
  warn: '<g class="pulse"><path class="y" d="M24 5l21 37H3z"/><path class="l thick" d="M24 18v12M24 36v.5"/></g>',
  bell: '<g class="sway"><path class="y" d="M24 5c-9 0-13 7-13 16 0 8-5 12-6 14h38c-1-2-6-6-6-14 0-9-4-16-13-16z"/><path class="e" d="M19 38h10c-1 7-9 7-10 0z"/></g><path class="l twinkle" d="M6 12c-2 3-3 5-3 9M42 12c2 3 3 5 3 9"/>',
  sparkle: '<path class="y twinkle" d="M20 6l5 13 13 5-13 5-5 13-5-13-13-5 13-5z"/><path class="g twinkle late" d="M37 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><circle class="g pulse" cx="38" cy="38" r="4"/>',
  family: '<circle class="s" cx="16" cy="14" r="8"/><path class="g" d="M3 42c0-22 26-22 26 0z"/><g class="pop"><circle class="s" cx="34" cy="21" r="7"/><path class="y" d="M23 43c0-18 22-18 22 0z"/></g>',
  chart: '<path class="l" d="M5 6v37h39"/><rect class="g rise" x="11" y="26" width="7" height="14"/><rect class="y rise late" x="22" y="17" width="7" height="23"/><rect class="e rise" x="33" y="9" width="7" height="31"/>',
  gear: '<g class="turn"><path class="g" d="M20 4h8l1 6 5 2 5-4 5 6-4 5 2 5 4 1v7l-6 1-2 5 3 5-6 5-4-4-5 2-1 4h-7l-1-6-5-2-5 4-5-6 4-5-2-5-4-1v-7l6-1 2-5-3-5 6-5 4 4 5-2z"/><circle class="y" cx="24" cy="24" r="7"/></g>',
  swap: '<g class="nudge"><path class="g" d="M6 13h24V6l13 11-13 11v-7H6z"/></g><path class="y" d="M42 30H18v-6L5 34l13 11v-7h24z"/>',
  bolt: '<path class="y pulse" d="M27 3L8 27h13l-3 18 22-27H26z"/>',
  water: '<path class="b bob" d="M24 4c10 14 15 21 15 28 0 8-6 13-15 13S9 40 9 32c0-7 5-14 15-28z"/><path class="lw" d="M16 32c0 4 3 7 6 7"/>',
  wifi: '<path class="l thick pulse" d="M5 18c11-11 27-11 38 0M12 27c7-7 17-7 24 0"/><circle class="g" cx="24" cy="38" r="5"/>',
  building: '<path class="g" d="M10 6h20v37H10z"/><path class="y" d="M30 18h10v25H30z"/><path class="lw pulse" d="M15 13h3M22 13h3M15 21h3M22 21h3M15 29h3M22 29h3"/><path class="l" d="M4 43h40"/>',
  umbrella: '<g class="sway"><path class="g" d="M3 24C6 1 42 1 45 24c-4-5-10-5-14 0-4-5-10-5-14 0-4-5-10-5-14 0z"/><path class="l" d="M24 24v14a5 5 0 0 1-9 2"/></g><path class="ly pulse" d="M37 32v5M42 28v5"/>',
  basket: '<path class="l" d="M15 20l8-13M33 20l-8-13"/><path class="y" d="M4 20h40v6H4z"/><path class="g" d="M8 26h32l-4 17H12z"/><path class="lw" d="M18 30v9M24 30v9M30 30v9"/>',
  receipt: '<path class="w" d="M10 4h28v40l-5-3-4 3-5-3-5 3-4-3-5 3z"/><path class="l" d="M16 14h16M16 21h16M16 28h10"/>',
  pencil: '<g class="nudge"><path class="y" d="M32 5l11 11-24 24-14 3 3-14z"/><path class="e" d="M32 5l11 11-5 5-11-11z"/></g>',
  shield: '<path class="g" d="M24 4l18 6v12c0 12-8 19-18 22C14 41 6 34 6 22V10z"/><path class="lw draw" pathLength="100" d="M15 23l6 6 12-13"/>',
  map: '<path class="t" d="M4 11l13-5 14 5 13-5v31l-13 5-14-5-13 5z"/><path class="l" d="M17 6v31M31 11v31"/><path class="lr draw" pathLength="100" d="M9 30c6-12 12 4 18-6s8-6 10-9"/><path class="r pulse" d="M37 9c8 0 4 8 0 13-4-5-8-13 0-13z"/>',
  clock: '<circle class="y" cx="24" cy="24" r="19"/><circle class="w" cx="24" cy="24" r="14"/><path class="l turn" d="M24 24V14"/><path class="l" d="M24 24l7 4"/><circle class="e" cx="24" cy="24" r="2"/>',
};

const ALIAS: Record<string, string> = {
  // the emoji these replace (also what the server and saved wants still send)
  "🛒": "cart", "🍛": "food", "🍜": "food", "🛍": "bag", "⛽": "fuel", "🏠": "home", "🏡": "home", "📱": "phone", "🌱": "sprout",
  "🪴": "pot", "🌳": "tree", "🏦": "bank", "🎬": "film", "💊": "pill", "🎓": "cap", "💸": "money", "💰": "moneybag", "🪙": "coin",
  "🛟": "ring", "✈": "plane", "🌅": "sunrise", "🚗": "car", "💍": "wedding", "🎯": "target", "💡": "bulb", "👍": "thumb", "🏃": "run",
  "🏆": "trophy", "🧾": "bill", "🐷": "piggy", "🫙": "jar", "🔥": "flame", "🎉": "party", "💬": "chat", "👀": "eyes", "👁": "eye",
  "🛣": "road", "💳": "card", "🎒": "backpack", "✅": "check", "🙏": "heart", "📘": "book", "🔒": "lock", "⚖": "scale", "📸": "camera",
  "🔎": "search", "🗂": "folder", "👉": "point", "💪": "muscle", "🎤": "mic", "🏖": "beach", "🏍": "motorbike", "🎧": "headphones",
  "🎮": "game", "👟": "shoe", "💻": "laptop", "🙂": "face", "😊": "face-partner", "👵": "face-parent", "😮": "wow", "👶": "baby",
  "💼": "briefcase", "✍": "pencil", "⚡": "bolt", "🕵": "search", "🗺": "map", "📈": "up", "📉": "down", "⛔": "stop", "⚠": "warn", "✨": "sparkle",
  // the design system's line-icon names
  house: "home", "receipt-text": "bill", "piggy-bank": "piggy", landmark: "bank", "message-circle": "chat", "arrow-left-right": "swap",
  users: "family", "chart-column": "chart", sparkles: "sparkle", "folder-open": "folder", settings: "gear", "credit-card": "card",
  zap: "bolt", droplets: "water", smartphone: "phone", "building-2": "building", "graduation-cap": "cap", "shopping-basket": "basket",
  utensils: "food", "triangle-alert": "warn", "shield-check": "shield",
};

/** The drawing's name, or "" when there is none. Emoji are looked up without their colour-style mark. */
export const artName = (name: string) => {
  const key = name.replace(/️/g, "");
  return DRAW[key] ? key : ALIAS[key] ?? "";
};

export function Art({ name, size, still }: { name: string; size?: number | string; still?: boolean }) {
  const found = artName(name);
  if (!found) return <span aria-hidden="true">{name}</span>;
  return <svg className={`art${still ? " still" : ""}`} data-art={found} viewBox="0 0 48 48" width={size ?? "1.35em"} height={size ?? "1.35em"}
    aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: DRAW[found] }} />;
}

// The compiled design system draws the menus and bill tiles; it looks for this.
(window as any).SvArt = Art;
