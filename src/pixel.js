export function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export const R = (c, x, y, w, h, color) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
export function poly(c, coords, color) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < coords.length; i += 2) {
    if (!i) c.moveTo(coords[i], coords[i + 1]);
    else c.lineTo(coords[i], coords[i + 1]);
  }
  c.closePath();
  c.fill();
}
export function line(c, x, y, xx, yy, col, width = 1) {
  const count = Math.ceil(Math.max(Math.abs(x - xx), Math.abs(y - yy)));
  for (let i = 0; i <= count; i++) {
    const t = i / (count || 1);
    R(c, x + (xx - x) * t, y + (yy - y) * t, width, width, col);
  }
}
