const paths = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  left: '<path d="M20 12H5m6 6-6-6 6-6"/>',
  external: '<path d="M13 5h6v6m0-6-8 8"/><path d="M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  home: '<path d="m3 11 9-8 9 8v9H3z"/><path d="M9 20v-6h6v6"/>',
  shuffle: '<path d="M3 6h3c4 0 5 12 10 12h5m-4-4 4 4-4 4M3 18h3c1.7 0 2.9-1.5 4-3.6M14 8c.8-1.2 1.9-2 3-2h4m-4-4 4 4-4 4"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5m9 2.5h-6.5M12 21v-6.5M3 12h6.5"/>',
  sheet: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7m-7 4h7"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-6-1-9 1v14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.1"/>',
  shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-5"/>',
  person: '<circle cx="12" cy="7" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  users: '<path d="M3 21v-2a6 6 0 0 1 12 0v2m2-7a5 5 0 0 1 4 5v2"/><circle cx="9" cy="7" r="3"/><path d="M16 4a3 3 0 0 1 0 6"/>',
  building: '<path d="M4 21V4h12v17M2 21h20m-6-11h4v11m-12 0v-5h4v5M8 8h.01M12 8h.01M8 12h.01M12 12h.01"/>',
  orbit: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-40 12 12)"/><path d="M17 4.5h.01"/>',
  paw: '<circle cx="6" cy="9" r="2"/><circle cx="10" cy="5.8" r="2"/><circle cx="15" cy="5.8" r="2"/><circle cx="19" cy="9" r="2"/><path d="M12 12c-2 0-4.2 2.4-5.3 4.1S6.6 20 9 20l3-1 3 1c2.4 0 3.4-2.2 2.3-3.9S14 12 12 12z"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  gem: '<path d="M6 4h12l4 6-10 11L2 10zM2 10h20M9 4l-2 6 5 11 5-11-2-6"/>',
  sword: '<path d="m14 4 6-1-1 6-8 8-5-5zM4 14l6 6m-5-1-2 2"/>',
  rocket: '<path d="M8 15c2-6 5-10 13-12-1 7-4 11-10 14zM8 12l-4 1-2 5 6-1m5 0-1 5 5-2 1-5M6 19l-2 2"/><circle cx="15.5" cy="8.5" r="1"/>',
  pen: '<path d="m4 16 12-12 4 4L8 20l-5 1 1-5zm10-10 4 4"/>',
  history: '<path d="M3 11a9 9 0 1 1 2 7m-2-7V4m0 7h7m2-4v6l3 2"/>',
  bookmark: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2"/>',
  zap: '<path d="m12 2-8 12h7l-1 8 10-13h-7z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  flag: '<path d="M5 22V3m0 1c5-3 9 3 14 0v11c-5 3-9-3-14 0"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  alert: '<path d="m12 3 10 18H2zM12 9v4m0 4v.1"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v5h16v-5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  print: '<path d="M7 8V3h10v5M7 17H4V8h16v9h-3m-10-3h10v7H7z"/>',
  trash: '<path d="M4 7h16m-14 0 1 14h10l1-14M9 7V4h6v3m-5 4v6m4-6v6"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m3 17 5-5 4 4 5-6 4 5"/><circle cx="9" cy="8" r="1.5"/>',
  star: '<path d="m12 3 2.7 5.6 6.3.8-4.6 4.4 1 6.2-5.4-3-5.4 3 1-6.2-4.6-4.4 6.3-.8z"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  settings: '<path d="M4 6h16M4 12h16M4 18h16"/><path d="M8 3v6m8 0v6m-7 0v6"/>',
};
export const icon = (name, cls = '') => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="icon ' + cls + '">' + (paths[name] ?? paths.book) + '</svg>';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value = '') => String(value ?? '').replace(/[&<>"']/g, (token) => entities[token]);
export const options = (values, current, placeholder = '') => (placeholder ? '<option value="">' + esc(placeholder) + '</option>' : '')
  + values.map((item) => {
    const value = typeof item === 'string' ? item : item.id;
    const label = typeof item === 'string' ? item : item.name;
    return '<option value="' + esc(value) + '"' + (value === current ? ' selected' : '') + '>' + esc(label) + '</option>';
  }).join('');
export const button = (text, action, name, cls = 'btn', attrs = '') => '<button type="button" class="' + cls + '" data-action="' + action + '" ' + attrs + '>' + (name ? icon(name) : '') + '<span>' + esc(text) + '</span></button>';
export const link = (text, href, name, cls = 'btn') => '<a class="' + cls + '" href="' + esc(href) + '">' + (name ? icon(name) : '') + '<span>' + esc(text) + '</span></a>';
export const badge = (text, cls = '') => '<span class="badge ' + cls + '">' + esc(text) + '</span>';

export function section(title, detail, body, glyph = 'sheet', tool = '') {
  return '<section class="panel sheet-section"><header class="section-header"><div class="section-mark">' + icon(glyph) +
    '</div><div><h2>' + esc(title) + '</h2>' + (detail ? '<p>' + esc(detail) + '</p>' : '') + '</div>' + tool +
    '</header><div class="section-body">' + body + '</div></section>';
}

export const input = (label, field, value, params = '') => '<label class="field">' + esc(label) + '<input data-field="' + esc(field) + '" value="' + esc(value) + '" ' + params + '></label>';
export const textarea = (label, field, value, params = '') => '<label class="field">' + esc(label) + '<textarea data-field="' + esc(field) + '" ' + params + '>' + esc(value) + '</textarea></label>';
export const select = (label, field, values, current, placeholder = '') => '<label class="field">' + esc(label) + '<select data-field="' + esc(field) + '">' + options(values, current, placeholder) + '</select></label>';
