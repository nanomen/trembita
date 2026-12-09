import route from "../data/route.json";
import { H, W, FAR, NEAR, LEVELS, limit } from "./world.js";
export { route };
const INK = "#17192d";
const palettes = [
  {
    sky: ["#747d8c", "#adc2c7", "#cec9c6", "#e5ded5"],
    haze: "#b47e87",
    wall: "#a88f9a",
    lit: "#d8b7a4",
    side: "#706778",
    sea: "#786b87",
    leaf: ["#343c44", "#4a5146", "#686744", "#8a7f50"],
    walk: "#8e797a",
  },
  {
    sky: ["#545a66", "#768e98", "#b4b8ba", "#d7c8b9"],
    haze: "#9f7588",
    wall: "#9f8399",
    lit: "#d1a2a1",
    side: "#645d77",
    sea: "#66658a",
    leaf: ["#273846", "#354c4e", "#56615a", "#797953"],
    walk: "#806e80",
  },
  {
    sky: ["#333438", "#545a66", "#817d85", "#b5a99e"],
    haze: "#876d88",
    wall: "#846f8d",
    lit: "#ae8d9b",
    side: "#504d6c",
    sea: "#514e73",
    leaf: ["#213341", "#33494b", "#445950", "#627354"],
    walk: "#706777",
  },
];
function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const R = (c, x, y, w, h, color) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
function poly(c, coords, color) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < coords.length; i += 2) {
    if (!i) c.moveTo(coords[i], coords[i + 1]);
    else c.lineTo(coords[i], coords[i + 1]);
  }
  c.closePath();
  c.fill();
}
function line(c, x, y, xx, yy, col, width = 1) {
  const count = Math.ceil(Math.max(Math.abs(x - xx), Math.abs(y - yy)));
  for (let i = 0; i <= count; i++) {
    const t = i / (count || 1);
    R(c, x + (xx - x) * t, y + (yy - y) * t, width, width, col);
  }
}
function nearestStation(center, points) {
  let nearest = Infinity,
    station = 0,
    walk = 0,
    angle = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i],
      dx = bx - ax,
      dy = by - ay,
      len = Math.hypot(dx, dy);
    if (!len) continue;
    const k = limit(
      ((center[0] - ax) * dx + (center[1] - ay) * dy) / (len * len),
      0,
      1,
    );
    const dist = Math.hypot(ax + dx * k - center[0], ay + dy * k - center[1]);
    if (dist < nearest) {
      nearest = dist;
      station = walk + len * k;
      angle = Math.atan2(dy, dx);
    }
    walk += len;
  }
  return { station, dist: nearest, angle };
}
function architecture(i) {
  const stage = route.stages[i],
    length = LEVELS[i].length;
  return route.features
    .filter((f) => f.kind === "building" && f.floors >= 3)
    .map((f) => {
      const pp = f.points.slice(0, -1),
        center = pp.reduce(
          ([a, b], [x, y]) => [a + x / pp.length, b + y / pp.length],
          [0, 0],
        );
      const n = nearestStation(center, stage.path);
      const along = pp.map(
        ([x, y]) => x * Math.cos(n.angle) + y * Math.sin(n.angle),
      );
      return {
        x: 100 + (n.station / stage.meters) * (length - 130),
        d: n.dist,
        w: limit((Math.max(...along) - Math.min(...along)) * 0.93, 27, 148),
        floors: f.floors,
        id: Number(f.id),
        landmark: route.landmarks.find((l) => l.id === f.id),
      };
    })
    .filter((f) => f.d < 365)
    .sort((a, b) => b.d - a.d);
}
const buildings = LEVELS.map((_, i) => architecture(i));
function house(c, x, base, width, floors, d, seed, p) {
  const h = Math.round(floors * (d > 230 ? 3 : 4.6)),
    w = Math.round(width),
    y = base - h;
  const rnd = rand(seed);
  R(c, x + 2, y - 2, w - 1, 2, p.side);
  R(c, x + 4, y - 4, Math.max(5, w * 0.13), 3, p.wall);
  R(c, x, y, w, h, p.wall);
  const side = Math.max(4, Math.round(w * 0.11));
  R(c, x + w - side, y, side, h, p.side);
  R(c, x, y, w - side, 2, p.lit);
  const cols = Math.max(3, Math.floor((w - side) / 5.6)),
    pitch = (w - side - 3) / cols,
    fh = h / floors;
  for (let j = 0; j < floors; j++) {
    R(c, x, y + (j + 1) * fh - 1, w - side, 1, p.side);
    for (let k = 0; k < cols; k++) {
      const xx = x + 2 + k * pitch,
        yy = y + j * fh + 1;
      if (k % 5 === 2) {
        R(c, xx - 1, yy, 4, fh - 1, p.lit);
        R(c, xx, yy, 2, 2, p.side);
      } else
        R(
          c,
          xx,
          yy,
          2,
          Math.max(1, fh - 2),
          rnd() > 0.78 ? "#ffd18a" : d > 230 ? "#796b80" : "#5c576d",
        );
    }
  }
  for (let q = 0; q < side; q += 4)
    for (let j = 1; j < floors; j++)
      R(c, x + w - side + q + 1, y + j * fh, 1, 2, "#49485e");
}
function tree(c, x, base, size, seed, p) {
  const r = rand(seed),
    w = size * 0.64,
    bottom = base - size * 0.22;
  R(c, x - 2, bottom - 12, 4, base - bottom + 12, "#34303a");
  line(c, x, base - 7, x - w * 0.4, bottom - 8, "#403644", 2);
  line(c, x, base - 8, x + w * 0.45, bottom - 13, "#403644", 2);
  for (let j = 0; j < 82; j++) {
    const angle = r() * Math.PI * 2,
      rad = Math.sqrt(r());
    const xx = x + Math.cos(angle) * w * 0.67 * rad,
      yy = base - size * 0.62 + Math.sin(angle) * size * 0.42 * rad;
    const a = 3 + r() * 7;
    const k = (yy - base + size) / size;
    const shade =
      k > 0.54 ? 0 : k > 0.34 ? Math.floor(r() * 2) : 1 + Math.floor(r() * 3);
    R(c, xx - a / 2, yy, a + 1, 4, p.leaf[shade]);
    R(c, xx - 1, yy - 2, a - 1, 8, p.leaf[shade]);
  }
}
function railing(c, x, y, length) {
  R(c, x, y, length, 1, "#edaa86");
  R(c, x, y + 1, length, 2, "#353746");
  R(c, x, y + 8, length, 1, "#41404e");
  for (let i = 0; i < length; i += 21) {
    R(c, x + i, y - 1, 2, 18, "#2b303c");
    R(c, x + i, y, 1, 14, "#8a7d80");
  }
}
function lamp(c, x, y, height) {
  R(c, x, y - height, 2, height, "#393944");
  R(c, x, y - height + 1, 1, height - 2, "#b29a92");
  line(c, x, y - height, x + 6, y - height - 5, "#49414b", 2);
  R(c, x + 6, y - height - 5, 9, 2, "#383540");
  R(c, x + 8, y - height - 3, 6, 2, "#ffe3a2");
}
function bench(c, x, y) {
  R(c, x, y - 9, 23, 3, "#5c4849");
  R(c, x, y - 6, 23, 2, "#bf8d71");
  R(c, x - 1, y - 3, 25, 2, "#875e59");
  R(c, x + 2, y - 2, 2, 4, "#32303c");
  R(c, x + 20, y - 2, 2, 4, "#32303c");
}
function pergola(c, x, y) {
  poly(
    c,
    [
      x,
      y,
      x,
      y - 29,
      x + 4,
      y - 34,
      x + 43,
      y - 34,
      x + 48,
      y - 29,
      x + 48,
      y,
      x + 44,
      y,
      x + 44,
      y - 28,
      x + 40,
      y - 30,
      x + 7,
      y - 30,
      x + 4,
      y - 27,
      x + 4,
      y,
    ],
    INK,
  );
  R(c, x + 4, y - 32, 37, 1, "#ac967d");
  for (let n = 5; n < 29; n += 3) R(c, x + 5, y - n, 7, 1, "#9c7660");
  bench(c, x + 6, y - 1);
}
function tower(c, x, y) {
  line(c, x - 9, y, x, y - 65, "#605669");
  line(c, x + 9, y, x, y - 65, "#605669");
  for (let j = 0; j < 5; j++) {
    let k = 9 - j * 1.4;
    line(c, x - k, y - j * 11, x + k - 1, y - (j + 1) * 11, "#605669");
    line(c, x + k, y - j * 11, x - k + 1, y - (j + 1) * 11, "#605669");
  }
  for (let j = 0; j < 3; j++) {
    R(c, x - 10 + j * 2, y - 49 - j * 6, 21 - j * 4, 1, "#5a5263");
  }
}
function makeBackdrop(i) {
  const p = palettes[i],
    canvas = document.createElement("canvas"),
    world = LEVELS[i].length;
  canvas.width = world + W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  c.imageSmoothingEnabled = false;
  const full = canvas.width,
    r = rand(5821 + i * 33);
  const grad = c.createLinearGradient(0, 0, 0, 178);
  p.sky.forEach((v, j) => grad.addColorStop(j / 3, v));
  c.fillStyle = grad;
  c.fillRect(0, 0, full, 210);
  for (let j = 0; j < 95; j++) {
    const x = r() * full,
      y = 12 + r() * 87,
      ww = 20 + r() * 76;
    R(c, x, y, ww, 3, "#f3f1ec67");
    R(c, x + ww * 0.2, y - 3, ww * 0.55, 4, "#e5ded580");
    R(c, x - 7, y + 4, ww * 0.73, 2, "#cbccc980");
  }
  for (let j = 0; j < full; j += 32) {
    let h = 10 + r() * 25;
    R(c, j, 164 - h, 34, h, p.haze);
    R(c, j + 2, 163 - h, 22, 2, p.lit);
  }
  for (let j = 220; j < full; j += 700) {
    tower(c, j, 161);
    for (let a = 0; a < 3; a++)
      for (let k = 0; k < 140; k++) {
        let t = k / 140;
        R(c, j + k * 5, 102 + a * 5 + 26 * 4 * t * (1 - t), 5, 1, "#635a7275");
      }
  }
  for (const f of buildings[i])
    if (i !== 0 || !f.landmark)
      house(
        c,
        f.x,
        158 + Math.max(0, 26 - f.d * 0.08),
        f.w,
        f.floors,
        f.d,
        f.id,
        p,
      );
  for (let x = -10; x < full; x += 7 + r() * 10)
    tree(c, x, 179, 13 + r() * 15, Math.floor(r() * 1e8), p);
  if (i === 0)
    for (const f of buildings[i].filter((b) => b.landmark)) {
      const xx = f.landmark.position * world,
        width = limit(f.w * 1.27, 70, 177);
      const facade =
        f.floors === 17
          ? { ...p, wall: "#cbccc9", lit: "#f3f1ec", side: "#817770" }
          : f.floors === 14
            ? { ...p, wall: "#a09081", lit: "#c4b9ab", side: "#61656e" }
            : { ...p, wall: "#bbc5c5", lit: "#e5ded5", side: "#747d8c" };
      house(c, xx - width / 2, 181, width, f.floors, 0, f.id, facade);
      if (f.floors === 4) {
        house(c, xx - width * 0.64, 181, width * 0.36, 4, 0, f.id + 1, {
          ...p,
          wall: "#b59e96",
          lit: "#d4baaa",
        });
        R(c, xx - 12, 176, 20, 5, "#5a6168");
        R(c, xx - 15, 175, 25, 2, "#d6b9a7");
      }
      if (f.floors === 17) {
        for (let a = 9; a < width - 10; a += 22)
          for (let j = 0; j < 17; j++) {
            R(c, xx - width / 2 + a, 104 + j * 4.55, 6, 4, "#b4b6b8");
            R(c, xx - width / 2 + a + 1, 104 + j * 4.55, 4, 2, "#677285");
          }
      }
    }
  if (i > 0) {
    R(c, 0, 181, full, 24, p.sea);
    for (let j = 0; j < 4100; j++) {
      let x = r() * full,
        y = 182 + r() * 21;
      R(c, x, y, 2 + r() * 19, 1, r() > 0.5 ? "#d79b9478" : "#333d6388");
    }
  } else {
    R(c, 0, 181, full, 18, "#585360");
    R(c, 0, 184, full, 2, "#a39895");
    for (let j = 0; j < full; j += 48) R(c, j, 190, 17, 1, "#d0b596");
  }
  R(c, 0, 205, full, 77, p.walk);
  R(c, 0, 202, full, 3, "#e4ac92");
  R(c, 0, 206, full, 2, "#5d5364");
  if (i !== 0) railing(c, 0, 188, full);
  for (let x = 32; x < full; x += 150 + r() * 140) {
    if (i !== 1 || r() > 0.55)
      tree(c, x, 205, 26 + r() * 30, Math.floor(r() * 1e6), p);
  }
  for (let x = 99; x < full; x += 184) {
    lamp(c, x, 211, 37 + Math.round(r() * 9));
    if (i === 1 && x % 3 === 0) pergola(c, x + 25, 209);
    else bench(c, x + 22, 209);
  }
  if (i === 2) {
    for (let x = 245; x < full; x += 700) {
      R(c, x, 180, 58, 27, "#39585d");
      poly(
        c,
        [
          x - 3,
          178,
          x + 46,
          174,
          x + 61,
          208,
          x + 55,
          208,
          x + 40,
          182,
          x - 3,
          184,
        ],
        "#b79678",
      );
      R(c, x + 4, 184, 33, 21, "#4b9a9a");
      R(c, x + 38, 186, 8, 19, "#42797e");
    }
  }
  if (i === 0) {
    for (const l of route.landmarks) {
      const x = Math.round(l.position * world),
        text =
          l.id === "34321753"
            ? "ШКОЛА 2087 · КОРПУС 4"
            : l.id === "34321751"
              ? "НОВОЧЕРКАССКИЙ Б-Р, 36"
              : "МАРШАЛА ГОЛОВАНОВА, 13";
      c.font = "bold 6px monospace";
      const width = Math.ceil(c.measureText(text).width) + 6;
      R(c, x - width / 2, 184, width, 11, "#e5d5ae");
      R(c, x - width / 2 + 1, 185, width - 2, 9, "#354f60");
      R(c, x - width / 2 + 4, 195, 2, 10, "#44434b");
      R(c, x + width / 2 - 6, 195, 2, 10, "#44434b");
      c.fillStyle = "#fff2cc";
      c.fillText(text, Math.round(x - width / 2 + 3), 192);
    }
    for (let x = 290; x < full; x += 560) {
      R(c, x, 178, 31, 22, "#40505b");
      R(c, x - 2, 176, 36, 3, "#322e3e");
      R(c, x + 2, 181, 13, 10, "#9c9f9e");
      R(c, x + 16, 182, 11, 16, "#6e7980");
      R(c, x + 2, 193, 13, 3, "#b48b71");
    }
  }
  for (let y of [216, 228, 246, 266, 280]) {
    R(c, 0, y, full, 1, "#4b45584a");
  }
  for (let k = 0; k < 3300; k++) {
    const x = r() * full,
      y = 211 + r() * 71;
    R(c, x, y, 1 + r() * 4, 1, r() > 0.5 ? "#dac1ad39" : "#423e5138");
  }
  R(c, 0, 275, full, 2, "#bd9b91");
  R(c, 0, 278, full, 4, "#484655");
  return canvas;
}
const cache = [];
function guitar(c, attack, sg) {
  c.save();
  c.translate(1, -20);
  c.rotate(attack > 0 ? (attack / 0.25) * 1.65 - 0.8 : sg ? -0.14 : 0.05);
  if (sg) {
    poly(
      c,
      [
        -11, 4, -8, 1, -4, 1, 0, -5, 1, 0, 5, 1, 9, -4, 8, 3, 5, 6, 3, 10, -3,
        12, -9, 11, -12, 8,
      ],
      INK,
    );
    poly(
      c,
      [
        -10, 5, -7, 2, -3, 2, 0, -2, 0, 2, 5, 2, 8, -1, 6, 4, 3, 6, 2, 9, -3,
        11, -8, 9, -10, 7,
      ],
      "#aa263c",
    );
    poly(c, [-4, 4, 3, 1, 4, 5, -1, 8, -5, 7], "#332632");
    R(c, 0, 3, 2, 2, "#e2d6c5");
    R(c, -3, 5, 2, 2, "#bfb9b4");
  } else {
    poly(
      c,
      [
        -14, 4, -11, 0, -7, -1, -4, 1, -2, 0, 0, -3, 4, -3, 7, 0, 8, 4, 5, 7, 2,
        7, -1, 9, -3, 13, -7, 15, -12, 14, -15, 11, -16, 7,
      ],
      INK,
    );
    poly(
      c,
      [
        -13, 5, -10, 1, -7, 1, -4, 3, -1, 1, 1, -1, 4, -1, 6, 1, 6, 4, 4, 6, 1,
        6, -2, 9, -4, 12, -8, 13, -11, 12, -14, 9,
      ],
      "#e4b570",
    );
    R(c, -3, 2, 5, 5, "#a57b4b");
    R(c, -2, 3, 3, 3, "#362b2a");
    R(c, -9, 8, 4, 2, "#684b3c");
    R(c, -11, 3, 3, 1, "#f5d29c");
  }
  line(c, 4, 3, 18, -5, INK, 3);
  line(c, 5, 3, 19, -5, sg ? "#54424a" : "#865e43", 2);
  line(c, 5, 3, 20, -6, "#c6ad90");
  R(c, 18, -7, 5, 4, sg ? "#3b3037" : "#ad8056");
  R(c, 20, -8, 2, 1, "#f1ddbd");
  c.restore();
}
function musician(c, p, t) {
  const left = p.hero === "ch",
    coat = left ? "#a94146" : "#298785",
    light = left ? "#e36855" : "#60beb3",
    skin = "#e4a979",
    hair = left ? "#332636" : "#dfbb77";
  const stride = p.moving ? Math.round(Math.sin(p.step) * 4) : 0,
    bob = p.z
      ? 1
      : p.moving
        ? Math.round(Math.cos(p.step * 2))
        : Math.round(Math.sin(t * 2) * 0.65);
  c.save();
  c.translate(Math.round(p.x), Math.round(p.y - p.z));
  c.scale(p.facing, 1);
  if (!p.hp) {
    c.rotate(-1.28);
    c.globalAlpha = 0.65;
  }
  if (p.inv > 0.01 && Math.floor(p.inv * 10) % 2) c.globalAlpha = 0.6;
  poly(
    c,
    [
      -6,
      -19,
      2,
      -18,
      1,
      -11,
      -5 - stride,
      -3,
      -2 - stride,
      -1,
      -12 - stride,
      -1,
      -12 - stride,
      -4,
      -8,
      -12,
    ],
    INK,
  );
  poly(
    c,
    [-5, -16, 0, -16, -2, -10, -7 - stride, -4, -10 - stride, -4],
    left ? "#49526a" : "#54717e",
  );
  poly(
    c,
    [
      0,
      -19,
      7,
      -18,
      7,
      -11,
      12 + stride,
      -4,
      15 + stride,
      -2,
      15 + stride,
      0,
      7 + stride,
      0,
      3,
      -8,
      -2,
      -11,
    ],
    INK,
  );
  poly(
    c,
    [1, -17, 6, -17, 5, -12, 10 + stride, -5, 8 + stride, -4, 3, -11],
    left ? "#3f485d" : "#618493",
  );
  R(c, -12 - stride, -1, 9, 1, "#99867c");
  R(c, 8 + stride, -1, 7, 1, "#99867c");
  c.translate(0, bob);
  poly(
    c,
    [
      -6, -37, 0, -38, 5, -35, 9, -32, 8, -23, 6, -17, -8, -16, -9, -25, -11,
      -29,
    ],
    INK,
  );
  poly(
    c,
    [
      -6, -35, -2, -35, 0, -31, 3, -35, 6, -32, 7, -25, 4, -20, -7, -19, -8,
      -29,
    ],
    coat,
  );
  poly(c, [-1, -34, 2, -33, 4, -29, 3, -21, -1, -20, -3, -28], "#303344");
  R(c, -7, -33, 3, 5, light);
  R(c, 4, -31, 2, 6, light);
  line(c, -7, -34, 5, -20, "#b39274", 2);
  R(c, -3, -39, 5, 5, "#b67b65");
  poly(
    c,
    [
      -6, -46, -3, -50, 4, -50, 8, -45, 7, -40, 9, -40, 7, -37, 3, -36, -3, -38,
      -6, -41,
    ],
    INK,
  );
  poly(
    c,
    [-3, -45, 5, -45, 6, -42, 7, -40, 5, -39, 4, -37, 0, -38, -3, -41],
    skin,
  );
  R(c, 4, -43, 2, 1, INK);
  R(c, 2, -39, 3, 1, "#a5695e");
  poly(
    c,
    [
      -7, -43, -6, -48, -3, -50, -4, -52, 0, -51, 2, -53, 4, -50, 7, -50, 8,
      -46, 5, -47, 3, -44, 2, -46, -1, -42, -3, -43, -4, -38, -7, -39,
    ],
    hair,
  );
  R(c, -4, -48, 7, 1, left ? "#65505a" : "#ffe3a5");
  guitar(c, p.attack, !left);
  const a = p.attack > 0.08 ? 5 : 0;
  poly(
    c,
    [-9, -32, -6, -32, -4, -25, 0, -22 + a, -1, -19 + a, -7, -21, -11, -28],
    INK,
  );
  poly(c, [-9, -31, -7, -30, -5, -25, -7, -24, -9, -26], light);
  line(c, -6, -24, 0, -21 + a, skin, 3);
  line(c, 6, -27, 11, -24, skin, 3);
  R(c, 11, -26, 3, 3, skin);
  c.restore();
}
function speaker(c, x, y, r, col) {
  const pts = (rr) => [
    x - rr + 2,
    y - rr,
    x + rr - 2,
    y - rr,
    x + rr,
    y - rr + 2,
    x + rr,
    y + rr - 2,
    x + rr - 2,
    y + rr,
    x - rr + 2,
    y + rr,
    x - rr,
    y + rr - 2,
    x - rr,
    y - rr + 2,
  ];
  poly(c, pts(r), INK);
  poly(c, pts(r - 2), col);
  R(c, x - 2, y - 2, 4, 4, "#171e30");
}
function enemy(c, e, i) {
  c.save();
  c.translate(Math.round(e.x), Math.round(e.y));
  c.scale(e.face, 1);
  if (e.hit > 0.08) c.filter = "brightness(1.65)";
  const boss = e.boss;
  const tape = e.type === "tape" || (boss && i === 1),
    k = boss ? (i === 2 ? 1.58 : 1.42) : 1;
  c.scale(k, k);
  const stride = Math.round(Math.sin(e.step) * 2);
  R(c, -10, -8, 4, 6, "#373847");
  R(c, 6, -9, 4, 7, "#434451");
  R(c, -12 - stride, -4, 8, 4, INK);
  R(c, 5 + stride, -4, 9, 4, INK);
  const glow = e.wind > 0 ? "#fff1a0" : boss ? "#ff6850" : "#ed935f";
  if (tape) {
    R(c, -15, -26, 30, 19, INK);
    R(c, -14, -24, 28, 15, boss ? "#984e68" : "#a47a76");
    R(c, -12, -23, 24, 7, "#d9b48d");
    R(c, -11, -16, 22, 2, "#eb795e");
    for (const x of [-7, 6]) {
      R(c, x - 3, -22, 6, 5, INK);
      R(c, x - 1, -21, 3, 2, glow);
    }
    poly(c, [-9, -8, -6, -13, 6, -13, 9, -8], "#474153");
    line(c, -15, -19, -20, -29, "#383344", 2);
    line(c, -20, -29, -15, -33, "#383344", 2);
  } else {
    const col = boss && i === 2 ? "#4d6674" : boss ? "#92504d" : "#586779";
    R(c, -12, -35, 25, 28, INK);
    R(c, -10, -33, 21, 24, col);
    R(c, -8, -31, 16, 3, "#222738");
    for (let x = -7; x < 8; x += 4) R(c, x, -30, 2, 1, glow);
    speaker(c, 0, -18, 7, boss ? "#c17465" : "#84929a");
    if (boss) {
      R(c, -10, -42, 19, 6, INK);
      R(c, -8, -40, 14, 2, glow);
      line(c, -10, -41, -13, -46, INK, 2);
    }
  }
  const swing = e.wind > 0 ? 8 : 0;
  line(c, 10, -20, 17 + swing, -15 - swing, INK, 4);
  R(c, 15 + swing, -16 - swing, 5, 4, glow);
  line(c, -12, -20, -16, -13, INK, 3);
  c.restore();
}
function barrier(c, x) {
  for (let y = FAR - 5; y <= NEAR + 6; y += 10) {
    R(c, x - 1, y, 14, 3, "#363543");
  }
  poly(
    c,
    [x - 3, FAR - 14, x + 9, FAR - 14, x + 16, NEAR - 9, x + 3, NEAR - 9],
    "#433c45",
  );
  poly(
    c,
    [x - 2, FAR - 14, x + 8, FAR - 14, x + 15, NEAR - 13, x + 3, NEAR - 13],
    "#e5a253",
  );
  for (let j = 0; j < 5; j++) {
    let y = FAR - 10 + j * 9,
      k = j * 1.3;
    poly(
      c,
      [x + k, y, x + 8 + k, y, x + 9 + k, y + 3, x + k, y + 3],
      "#533f47",
    );
  }
}
function comboAmp(c, a) {
  const x = a.x,
    y = a.y;
  R(c, x - 19, y - 26, 37, 26, INK);
  R(c, x - 17, y - 24, 33, 21, "#54545a");
  R(c, x - 16, y - 23, 31, 4, "#c3ad8c");
  for (let i = 0; i < 5; i++) R(c, x - 14 + i * 4, y - 22, 2, 2, "#35343a");
  R(c, x + 11, y - 22, 2, 2, "#e5ded5");
  speaker(c, x - 8, y - 11, 7, "#8f877d");
  speaker(c, x + 7, y - 11, 7, "#8f877d");
  R(c, x - 13, y - 1, 4, 3, INK);
  R(c, x + 10, y - 1, 4, 3, INK);
  R(c, x - 6, y - 28, 12, 2, INK);
}
function arcs(c, x, y, dir, color, scale) {
  for (let j = 1; j <= 3; j++)
    for (let k = -6; k <= 6; k++) {
      const rad = j * 4 * scale,
        ang = k / 6;
      R(c, x + Math.cos(ang) * rad * dir, y + Math.sin(ang) * rad, 2, 2, color);
    }
}
function effect(c, f) {
  const frac = 1 - f.t / 0.28,
    x = f.x,
    y = f.y;
  const col =
    f.type === "hurt"
      ? "#ff765c"
      : f.type === "wave"
        ? "#80ffdc"
        : f.type === "foe"
          ? "#fc937d"
          : "#ffe48b";
  if (f.type === "super-ch") {
    for (let j = 0; j < 80; j++) {
      const ang = (j * Math.PI) / 40;
      R(
        c,
        x + Math.cos(ang) * 132 * frac,
        y + Math.sin(ang) * 36 * frac,
        3,
        2,
        "#f5deaf",
      );
    }
  } else if (f.type === "super-l") {
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 42; k++) {
        const xx = k * 4 * frac;
        R(
          c,
          x + f.dir * xx,
          y + j * 4 + Math.sin(k * 0.8) * 4,
          4,
          2,
          "#fac9cd",
        );
      }
  } else if (["acoustic", "electric"].includes(f.type)) {
    arcs(c, x, y, f.dir, "#eed9b5", 0.45 + frac * 0.55);
  }
  for (let i = 0; i < (f.type.startsWith("super") ? 16 : 7); i++) {
    const a = i * 2.4,
      r = 3 + frac * (f.type === "wave" ? 54 : 17);
    R(
      c,
      x + Math.cos(a) * r,
      y + Math.sin(a) * r * 0.64,
      frac > 0.75 ? 1 : 3,
      2,
      col,
    );
  }
  if (["acoustic", "electric", "wave"].includes(f.type)) {
    c.font = "bold 10px monospace";
    c.fillStyle = col;
    c.fillText("♪", x + f.dir * frac * 19, y - 5 - frac * 12);
  }
}
export function renderGame(canvas, s, camera) {
  const c = canvas.getContext("2d");
  c.imageSmoothingEnabled = false;
  cache[s.level] ??= makeBackdrop(s.level);
  const cam = Math.round(camera);
  c.drawImage(cache[s.level], cam, 0, W, H, 0, 0, W, H);
  c.save();
  c.translate(-cam, 0);
  for (const x of LEVELS[s.level].barriers)
    if (x > cam - 18 && x < cam + W) barrier(c, x);
  if (s.amp) {
    for (const p of s.players.filter((p) => p.plugged)) {
      const mid = (p.x + s.amp.x) / 2;
      line(
        c,
        s.amp.x + 13,
        s.amp.y - 18,
        mid,
        Math.max(p.y, s.amp.y) + 1,
        "#302c2c",
        2,
      );
      line(
        c,
        mid,
        Math.max(p.y, s.amp.y) + 1,
        p.x - 5,
        p.y - p.z - 17,
        "#302c2c",
        2,
      );
    }
    comboAmp(c, s.amp);
  }
  for (const n of s.notes || [])
    arcs(
      c,
      n.x,
      n.y - n.z,
      n.dir,
      n.hero === "ch" ? "#fff1c9" : "#f3afa9",
      1.12,
    );
  for (const actor of [...s.players, ...s.enemies]) {
    c.fillStyle = "#25203755";
    c.beginPath();
    c.ellipse(actor.x, actor.y + 1, actor.boss ? 18 : 11, 3, 0, 0, Math.PI * 2);
    c.fill();
  }
  for (const item of [...s.players, ...s.enemies].sort((a, b) => a.y - b.y)) {
    if (item.hero) musician(c, item, s.time);
    else enemy(c, item, s.level);
  }
  for (const w of s.pulses) {
    for (let z = 0; z < 8; z++)
      R(
        c,
        w.x + Math.sin(z * 1.8 + s.time * 14) * 3,
        FAR + z * 6,
        3,
        5,
        "#f8bc78",
      );
  }
  for (const f of s.fx) effect(c, f);
  c.restore();
}
