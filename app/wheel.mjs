import { weight } from './randomness.mjs';

const PALETTE = [
  ['#2055b3', '#fff', 'blue'], ['#f4be53', '#091323', 'gold'],
  ['#263451', '#edf3ff', 'navy'], ['#e6edf7', '#102340', 'white'],
  ['#3a8be5', '#071424', 'blue'], ['#80d9ce', '#0a2930', 'mint'],
  ['#172842', '#fff', 'navy'], ['#dd8b6a', '#141b28', 'rust'],
];

export function proportions(items) {
  const sum = items.reduce((total, item) => total + weight(item), 0);
  let start = 0;
  return items.map((item) => {
    const share = weight(item) / sum;
    const span = share * 2 * Math.PI;
    const segment = { ...item, share, start, span, mid: start + span / 2 };
    start += span;
    return segment;
  });
}

export function rotationFor(items, index) {
  const segment = proportions(items)[index];
  return segment ? (360 - segment.mid * 180 / Math.PI) % 360 : 0;
}

function wheelColors(count) {
  const colors = Array.from({ length: count }, (_, i) => PALETTE[i % PALETTE.length]);
  if (count > 1 && colors.at(-1)[2] === colors[0][2]) {
    colors[count - 1] = PALETTE.find((color) => color[2] !== colors[0][2] && color[2] !== colors[count - 2][2]);
  }
  return colors;
}

function labelLines(label) {
  const words = label.split(/\s+/);
  if (label.length < 22 || words.length < 2) return [label];
  let best;
  for (let index = 1; index < words.length; index++) {
    const left = words.slice(0, index).join(' ');
    const right = words.slice(index).join(' ');
    const longest = Math.max(left.length, right.length);
    if (!best || longest < best.longest) best = { longest, lines: [left, right] };
  }
  return best.lines;
}

function positionLabel(ctx, segment, radius, hub, minFont) {
  const lines = labelLines(segment.name);
  const slope = Math.tan(Math.min(segment.span / 2, Math.PI / 2));
  const limit = radius - 15;
  for (let font = 34; font >= minFont; font--) {
    ctx.font = '800 ' + font + 'px "Barlow Condensed", sans-serif';
    const lineHeight = font + 2;
    const height = lineHeight * lines.length / 2 + 5;
    const inner = Math.max(hub, height / slope);
    if (inner >= limit || height >= limit) continue;
    const outer = Math.sqrt(limit * limit - height * height);
    const width = Math.max(...lines.map((line) => ctx.measureText(line).width));
    if (width + 8 <= outer - inner) return { lines, font, lineHeight, distance: (inner + outer) / 2 };
  }
  return null;
}

export function drawWheel(canvas, items, rotation = 0) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const size = canvas.width;
  const radius = size / 2 - 14;
  const segments = proportions(items);
  const colors = wheelColors(items.length);
  const minFont = Math.ceil(size * 10 / (canvas.clientWidth || size));
  const labels = segments.length > 18 ? [] :
    segments.map((segment) => positionLabel(ctx, segment, radius, size * .125 + 10, minFont));
  const showLabels = segments.length > 0 && labels.length === segments.length && labels.every(Boolean);
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  segments.forEach((item, index) => {
    const from = item.start - Math.PI / 2 + rotation * Math.PI / 180;
    const [bg, fg] = colors[index];
    ctx.beginPath();
    if (segments.length === 1) {
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
    } else {
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, from, from + item.span);
    }
    ctx.closePath();
    ctx.fillStyle = bg;
    ctx.fill();
    if (segments.length > 1) {
      ctx.strokeStyle = '#0e1930';
      ctx.lineWidth = items.length > 35 ? 1 : 3;
      ctx.stroke();
    }
    if (!showLabels) return;

    const { lines, font, lineHeight, distance } = labels[index];
    const theta = from + item.span / 2;
    ctx.save();
    ctx.clip();
    ctx.translate(Math.cos(theta) * distance, Math.sin(theta) * distance);
    ctx.rotate(theta + (Math.cos(theta) < 0 ? Math.PI : 0));
    ctx.font = '800 ' + font + 'px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;
    for (const [position, line] of lines.entries()) {
      ctx.fillText(line, 0, (position - (lines.length - 1) / 2) * lineHeight);
    }
    ctx.restore();
  });
  ctx.beginPath();
  ctx.arc(0, 0, radius + 1, 0, Math.PI * 2);
  ctx.strokeStyle = '#253858';
  ctx.lineWidth = 15;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius - 5, 0, Math.PI * 2);
  ctx.strokeStyle = '#b6c6df';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  return showLabels;
}
