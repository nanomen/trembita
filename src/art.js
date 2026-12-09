import route from "../data/route.json";
import { H, W, FAR, NEAR, LEVELS, limit } from "./world.js";
import { speakerPhase } from "./levels.js";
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
// The routes share the same map projection but change surfaces and silhouettes as you walk.
function courtFence(c, x, y, w) {
  R(c, x, y, w, 22, "#778a8760");
  for (let j = 0; j < w - 10; j += 9) {
    line(c, x + j, y + 1, x + j + 10, y + 20, "#9aaca177");
    line(c, x + j, y + 20, x + j + 10, y + 1, "#9aaca177");
  }
  for (let j = 0; j < w; j += 38) R(c, x + j, y - 1, 2, 24, "#414e51");
  R(c, x, y, w, 1, "#455c60");
  R(c, x + w * 0.72, y - 13, 3, 26, "#585967");
  R(c, x + w * 0.72 - 9, y - 16, 20, 11, "#d7c8ae");
  R(c, x + w * 0.72 - 4, y - 8, 12, 2, "#ae583e");
  line(c, x + w * 0.72 - 3, y - 6, x + w * 0.72, y - 2, "#e2d8c1");
  line(c, x + w * 0.72 + 5, y - 6, x + w * 0.72 + 2, y - 2, "#e2d8c1");
}
function garageRow(c, x, y, count) {
  const colors = ["#677e84", "#9d7b6c", "#89908b", "#777b86"];
  for (let j = 0; j < count; j++) {
    const xx = x + j * 42,
      body = colors[j % colors.length];
    R(c, xx, y - 23, 43, 24, "#564f55");
    R(c, xx + 2, y - 22, 38, 21, body);
    R(c, xx - 2, y - 25, 45, 3, "#c7b9a6");
    R(c, xx + 21, y - 22, 1, 21, "#575861");
    for (let k = 5; k < 38; k += 4) R(c, xx + k, y - 20, 1, 17, "#45485238");
    R(c, xx + 18, y - 12, 2, 2, "#d2c7ac");
  }
}
function canopy(c, x, y) {
  R(c, x, y - 32, 3, 33, "#485362");
  R(c, x + 62, y - 32, 3, 33, "#485362");
  poly(
    c,
    [x - 6, y - 32, x + 12, y - 42, x + 54, y - 42, x + 70, y - 32],
    "#697f7b",
  );
  R(c, x - 6, y - 32, 77, 3, "#d6bda0");
  bench(c, x + 20, y);
}
function truss(c, x, y, w, h) {
  const top = y - h;
  for (const xx of [x, x + w - 7]) {
    R(c, xx, top, 2, h, "#454955");
    R(c, xx + 6, top, 2, h, "#737780");
    for (let j = 0; j < h - 6; j += 9)
      line(c, xx + 1, top + j, xx + 6, top + j + 8, "#838084");
  }
  R(c, x, top, w, 2, "#a39a98");
  R(c, x, top + 7, w, 2, "#555765");
  for (let k = 1; k < w - 7; k += 13) {
    line(c, x + k, top + 7, x + k + 6, top + 1, "#8a878c");
    line(c, x + k + 6, top + 1, x + k + 12, top + 7, "#777882");
  }
  for (let k = 16; k < w - 10; k += 32) {
    R(c, x + k, top + 9, 7, 4, "#2e3441");
    R(c, x + k + 1, top + 13, 5, 2, k % 3 ? "#f3d8a2" : "#b6dae0");
    poly(
      c,
      [x + k + 2, top + 15, x + k + 5, top + 15, x + k + 20, y, x + k - 12, y],
      k % 3 ? "#ecd4a318" : "#a9d5dd1f",
    );
  }
}
function decorateRoute(c, level, full) {
  const rnd = rand(1707 + level.length);
  level.sections.forEach((part, i) => {
    const x = part.x,
      end = level.sections[i + 1]?.x ?? full,
      span = end - x,
      scene = part.scene;
    c.save();
    c.beginPath();
    c.rect(x, 0, span, H);
    c.clip();
    if (scene === "parking" || scene === "garages") {
      R(c, x, 218, span, 54, scene === "parking" ? "#78768099" : "#827b7688");
      for (let j = x + 14; j < end; j += 88) {
        line(c, j, 223, j - 8, 239, "#d3c7ac");
        R(c, j - 8, 239, 29, 1, "#d3c7ac");
      }
      if (scene === "garages")
        for (let j = x + 28; j < end; j += 330) garageRow(c, j, 207, 5);
      else
        for (let j = x + 75; j < end; j += 370) {
          R(c, j, 181, 49, 2, "#cbbeb2");
          R(c, j + 2, 183, 2, 22, "#595866");
          R(c, j + 42, 183, 2, 22, "#595866");
          bench(c, j + 8, 204);
        }
    }
    if (scene === "court") {
      R(c, x, 216, span, 56, "#a77966");
      R(c, x, 219, span, 2, "#e3cdb0");
      R(c, x, 268, span, 2, "#e3cdb0");
      for (let j = x + 30; j < end; j += 274) {
        courtFence(c, j, 180, 154);
        R(c, j + 70, 219, 2, 49, "#e3cdb0");
        c.strokeStyle = "#e3cdb0";
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(j + 71, 244, 23, 12, 0, 0, Math.PI * 2);
        c.stroke();
        R(c, j + 170, 228, 38, 1, "#e3cdb0");
        R(c, j + 170, 228, 1, 30, "#e3cdb0");
        R(c, j + 170, 257, 38, 1, "#e3cdb0");
      }
    }
    if (["shore", "boardwalk", "pier"].includes(scene)) {
      if (scene === "shore") {
        for (let j = x + 18; j < end; j += 83)
          for (let k = 0; k < 11; k++) {
            const xx = j + rnd() * 26,
              yy = 201 + rnd() * 3;
            line(c, xx, yy, xx - 3, yy - 8 - rnd() * 6, "#707d5c");
            R(c, xx - 4, yy - 14, 2, 4, "#796649");
          }
      } else {
        R(c, x, 207, span, 66, scene === "pier" ? "#907c69" : "#a18b77");
        for (let j = x; j < end; j += 12) {
          R(c, j, 207, 1, 66, "#665c5c");
          R(c, j + 1, 208, 1, 64, "#c1a68a");
          for (const yy of [211, 241, 268]) R(c, j + 4, yy, 1, 1, "#514e54");
          R(c, j + 5, 223 + rnd() * 25, 1, 4 + rnd() * 15, "#78675f70");
        }
        for (let j = x + 15; j < end; j += 84) {
          R(c, j, 190, 5, 16, "#5d595d");
          R(c, j - 1, 189, 6, 2, "#c2ab8c");
        }
        for (let j = x + 60; j < end; j += 350)
          if (scene === "pier") canopy(c, j, 203);
          else pergola(c, j, 201);
      }
      for (let j = x + 60; j < end; j += 203) {
        const yy = 186 + rnd() * 9;
        R(c, j, yy, 18, 2, "#e0bfaa77");
        R(c, j + 4, yy - 3, 8, 3, "#625e60");
        R(c, j + 11, yy - 5, 3, 3, "#a29279");
        R(c, j + 14, yy - 4, 2, 1, "#d3b896");
      }
    }
    if (scene === "cycle") {
      R(c, x, 213, span, 60, "#80685f");
      R(c, x, 213, span, 2, "#d4c7ad");
      R(c, x, 272, span, 2, "#d4c7ad");
      for (let j = x; j < end; j += 39) R(c, j, 242, 19, 1, "#d4c7ad");
      for (let j = x + 65; j < end; j += 260) {
        for (const xx of [j, j + 14]) {
          c.strokeStyle = "#dbcfba";
          c.lineWidth = 1;
          c.beginPath();
          c.ellipse(xx, 256, 4, 3, 0, 0, Math.PI * 2);
          c.stroke();
        }
        line(c, j, 256, j + 4, 249, "#dbcfba");
        line(c, j + 4, 249, j + 9, 256, "#dbcfba");
        line(c, j + 9, 256, j + 13, 248, "#dbcfba");
      }
    }
    if (scene === "avenue") {
      for (let j = x + 45; j < end; j += 208) {
        canopy(c, j, 203);
        R(c, j + 82, 207, 71, 5, "#676c62");
        R(c, j + 84, 201, 67, 6, "#526348");
        for (let k = 0; k < 21; k++)
          R(
            c,
            j + 85 + rnd() * 62,
            199 + rnd() * 7,
            2,
            2,
            rnd() > 0.5 ? "#be927e" : "#cfb082",
          );
      }
    }
    if (scene === "stage") {
      R(c, x, 211, span, 63, "#77717b");
      for (let j = x; j < end; j += 54) {
        R(c, j, 212, 1, 61, "#514e5a");
        R(c, j + 1, 265, 46, 1, "#969199");
      }
      for (let j = x + 35; j < end; j += 364) {
        truss(c, j, 203, 225, 70);
        R(c, j + 34, 161, 152, 28, "#434351");
        R(c, j + 36, 164, 148, 1, "#cbb5a0");
        c.font = "bold 10px monospace";
        c.fillStyle = "#e8d8b9";
        c.fillText("МАРЬИНО  /  LIVE", j + 60, 179);
        for (const xx of [j + 8, j + 199]) {
          R(c, xx, 177, 18, 25, "#363642");
          speaker(c, xx + 9, 193, 6, "#777785");
          speaker(c, xx + 9, 183, 4, "#7b777c");
        }
        for (let k = 0; k < 9; k++)
          R(c, j + 20 + k * 22, 201, 4, 2, k % 2 ? "#dcba8f" : "#adc9c7");
      }
    }
    c.restore();
  });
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
  if (i === 2) {
    for (let j = 0; j < full / 4; j++) {
      const xx = r() * full,
        yy = r() * 83;
      if (r() > 0.53) R(c, xx, yy, 1, 1, "#ddd6c57a");
    }
  }
  c.save();
  if (i === 1) {
    c.translate(0, 6);
    c.scale(1, 0.73);
  }
  if (i === 2) {
    c.translate(0, 3);
    c.scale(1, 0.86);
  }
  for (let j = 0; j < full; j += 32) {
    let h = 10 + r() * 25;
    R(c, j, 164 - h, 34, h, p.haze);
    R(c, j + 2, 163 - h, 22, 2, p.lit);
  }
  for (let j = 220; j < full && i !== 2; j += i === 1 ? 1800 : 950) {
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
  c.restore();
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
    const bank = i === 1 ? 136 : 156;
    const water = c.createLinearGradient(0, bank, 0, 205);
    water.addColorStop(0, i === 1 ? "#a7afac" : "#99939c");
    water.addColorStop(0.35, i === 1 ? "#859b9f" : "#797987");
    water.addColorStop(1, p.sea);
    R(c, 0, bank, full, 205 - bank, water);
    for (const f of buildings[i]) {
      for (let depth = 0; depth < Math.min(33, f.floors * 2); depth += 2) {
        const shift = Math.round(3 * Math.sin(f.x + depth * 0.6));
        R(c, f.x + shift, bank + depth, f.w, 1, "#4b536429");
        for (let wx = 4; wx < f.w; wx += 9)
          R(c, f.x + wx + shift, bank + depth, 3, 1, "#e1d1ad42");
      }
    }
    for (let j = 0; j < full; j += 3) {
      const xx = r() * full,
        yy = bank + 1 + r() * (203 - bank);
      R(c, xx, yy, 2 + r() * 14, 1, r() > 0.5 ? "#ead2b57c" : "#45586c65");
    }
    if (i === 2) {
      R(c, 0, 183, full, 19, "#626f60");
      R(c, 0, 183, full, 2, "#85917c");
      for (let j = 0; j < full; j += 3)
        R(
          c,
          j,
          186 + r() * 14,
          2 + r() * 5,
          1,
          r() > 0.5 ? "#829079" : "#576857",
        );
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
  decorateRoute(c, LEVELS[i], full);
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
  }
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
  if (e.type === "vinyl") {
    const gold = e.wind > 0 ? "#ffe294" : "#c0a6c8";
    poly(c, [-13, -26, -9, -31, 8, -31, 13, -24, 10, -9, -10, -9], INK);
    poly(c, [-10, -24, -6, -29, 7, -29, 10, -23, 7, -12, -7, -12], "#806788");
    R(c, -7, -30, 14, 3, "#9ccac0");
    R(c, 0, -26, 6, 2, gold);
    R(c, -15, -21, 28, 6, INK);
    R(c, -13, -20, 25, 2, "#b3aaa6");
    const rx = e.wind > 0 ? 14 : 5,
      ry = e.wind > 0 ? -31 : -19;
    R(c, rx - 7, ry - 2, 15, 4, INK);
    R(c, rx - 4, ry - 3, 9, 6, "#424454");
    R(c, rx - 2, ry - 1, 5, 2, gold);
    R(c, -7, -35, 13, 3, INK);
    R(c, -9, -33, 4, 7, "#ad98b3");
    R(c, 6, -33, 4, 7, "#ad98b3");
    if (e.wind > 0) {
      R(c, rx + 8, ry - 4, 6, 1, gold);
      R(c, rx + 9, ry + 2, 4, 1, gold);
    }
    c.restore();
    return;
  }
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
function streetProp(c, o, time) {
  const x = o.x,
    w = o.width,
    y = o.bottom,
    h = o.bottom - o.top;
  if (o.kind === "rail") {
    for (let yy = o.top; yy <= y; yy += 10) {
      R(c, x - 2, yy, 15, 2, "#48454b");
    }
    R(c, x + 1, o.top - 11, w - 2, h + 5, "#5c5151");
    R(c, x + 2, o.top - 14, w - 2, h + 5, "#d59c57");
    for (let yy = o.top - 11; yy < y - 10; yy += 9)
      R(c, x + 2, yy, w - 2, 3, "#675051");
    return;
  }
  if (o.kind === "car") {
    const color = x % 2 ? "#637987" : "#947668";
    poly(
      c,
      [
        x - 2,
        y - 11,
        x + 3,
        y - 16,
        x + 16,
        y - 18,
        x + 25,
        y - 28,
        x + w - 21,
        y - 28,
        x + w - 10,
        y - 18,
        x + w - 2,
        y - 16,
        x + w + 1,
        y - 8,
        x + w - 3,
        y - 5,
        x,
        y - 5,
      ],
      INK,
    );
    poly(
      c,
      [
        x + 2,
        y - 12,
        x + 5,
        y - 15,
        x + 18,
        y - 16,
        x + 27,
        y - 26,
        x + w - 22,
        y - 26,
        x + w - 12,
        y - 16,
        x + w - 4,
        y - 14,
        x + w - 2,
        y - 8,
        x + 2,
        y - 7,
      ],
      color,
    );
    poly(
      c,
      [x + 21, y - 17, x + 28, y - 24, x + 40, y - 24, x + 40, y - 17],
      "#b4c4c5",
    );
    poly(
      c,
      [x + 43, y - 24, x + w - 23, y - 24, x + w - 15, y - 17, x + 43, y - 17],
      "#a4b6bc",
    );
    R(c, x + 3, y - 12, w - 6, 1, "#c5b6a5");
    R(c, x + 1, y - 11, 4, 2, "#d3a397");
    R(c, x + w - 6, y - 13, 5, 3, "#f0dfb9");
    for (const wheel of [x + 14, x + w - 14]) {
      R(c, wheel - 4, y - 8, 9, 7, INK);
      R(c, wheel - 2, y - 6, 5, 4, "#9f9a98");
    }
    return;
  }
  if (o.kind === "case") {
    R(c, x, o.top - 9, w, h + 9, INK);
    R(c, x + 2, o.top - 7, w - 4, h + 3, "#596670");
    R(c, x + 2, y - 15, w - 4, 11, "#43545e");
    for (const xx of [x + 3, x + w - 7]) {
      R(c, xx, o.top - 6, 2, h + 2, "#b1b1a4");
      R(c, xx, y - 2, 4, 3, INK);
    }
    R(c, x + w / 2 - 3, y - 11, 7, 2, "#c8baa6");
    return;
  }
  if (o.kind === "gap") {
    R(c, x, o.top, w, h, "#484e61");
    R(c, x, o.top, w, 4, "#4e4448");
    for (let j = 1; j < h - 3; j += 7) {
      const xx = x + 3 + ((j * 7 + Math.floor(time * 5)) % Math.max(1, w - 12));
      R(c, xx, o.top + j + 2, 7, 1, "#8997a4");
    }
    for (const xx of [x - 2, x + w - 1]) {
      R(c, xx, o.top, 3, h, "#c4a383");
      for (let k = 2; k < h; k += 11) R(c, xx - 2, o.top + k, 6, 2, "#a08a75");
    }
    return;
  }
  const phase = speakerPhase(o, time),
    active = phase === "burst",
    warm = phase === "warning";
  const col = active ? "#ffd39e" : warm ? "#dba46c" : "#94959b";
  R(c, x, o.top, w, h, active ? "#ecb87388" : warm ? "#d4a37650" : "#7e81864d");
  for (let j = x; j < x + w; j += 9) {
    R(c, j, o.top, 5, 2, col);
    R(c, j, y, 5, 2, col);
  }
  for (const xx of [x, x + w - 12]) {
    R(c, xx, o.top - 15, 12, 16, INK);
    speaker(c, xx + 6, o.top - 7, 5, col);
  }
  if (active)
    for (let k = 0; k < 4; k++)
      for (let j = 2; j < w - 2; j += 3)
        R(
          c,
          x + j,
          o.top + 5 + (k * (h - 6)) / 4 + Math.sin(j * 0.27 + time * 20) * 3,
          3,
          2,
          "#ffdb9e",
        );
  if (warm) {
    c.font = "bold 9px monospace";
    c.fillStyle = col;
    c.fillText("!", x + w / 2 - 2, o.top - 4);
  }
}
function chargeBox(c, b, time) {
  const x = b.x,
    y = b.y - 1,
    bob = Math.round(Math.sin(time * 4 + x) * 1.5);
  R(c, x - 12, y + 1, 25, 3, "#322f4055");
  R(c, x - 11, y - 16 + bob, 23, 16, INK);
  R(c, x - 10, y - 15 + bob, 21, 3, "#e4c89b");
  R(c, x - 9, y - 11 + bob, 19, 10, "#527373");
  R(c, x - 3, y - 19 + bob, 8, 2, INK);
  R(c, x - 4, y - 17 + bob, 2, 3, INK);
  R(c, x + 4, y - 17 + bob, 2, 3, INK);
  for (const xx of [x - 9, x + 8]) R(c, xx, y - 12 + bob, 2, 10, "#b7cac0");
  poly(
    c,
    [
      x + 1,
      y - 13 + bob,
      x - 4,
      y - 7 + bob,
      x,
      y - 7 + bob,
      x - 2,
      y - 2 + bob,
      x + 5,
      y - 9 + bob,
      x + 1,
      y - 9 + bob,
    ],
    "#ffe7a3",
  );
  R(c, x + 12, y - 15 - bob, 5, 1, "#fff1bd");
  R(c, x + 14, y - 17 - bob, 1, 5, "#fff1bd");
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
  if (f.type === "charge-box") {
    c.font = "bold 9px monospace";
    c.textAlign = "center";
    const y = Math.round(f.y - (0.95 - f.t) * 18);
    c.fillStyle = INK;
    c.fillText("+" + f.amount + " ⚡", f.x + 1, y + 1);
    c.fillStyle = "#ffecaf";
    c.fillText("+" + f.amount + " ⚡", f.x, y);
    c.textAlign = "left";
    return;
  }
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
  const visible = (o) =>
    o.x + (o.width || 18) >= cam - 16 && o.x <= cam + W + 16;
  for (const o of LEVELS[s.level].terrain)
    if (visible(o)) streetProp(c, o, s.time);
  for (const b of s.boxes) if (visible(b)) chargeBox(c, b, s.time);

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
  for (const d of s.discs) {
    R(c, d.x - 7, d.y, 13, 2, "#35344355");
    R(c, d.x - 9, d.y - 18, 18, 4, INK);
    R(c, d.x - 7, d.y - 19, 14, 2, "#c1a3ce");
    R(c, d.x - 3, d.y - 17, 6, 2, "#f5d49e");
    R(c, d.x - d.dir * 12, d.y - 17, 4, 1, "#e0c3db");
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
