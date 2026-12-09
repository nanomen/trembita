import { walkerPosition, dogOwner } from "./dogs.js";
import { R, line, poly, rand } from "./pixel.js";
import {
  schoolBlock,
  schoolFence,
  schoolRooms,
  students,
  drawBusinesses,
} from "./districtScenery.js";
import {
  route,
  places,
  nearestStation,
  worldAt,
  waterDistances,
} from "./geography.js";
const fountainX = places.find((p) => p.key === "fountain").x;
import { H, W, FAR, NEAR, LEVELS, limit } from "./world.js";
import { SCHOOL, speakerPhase } from "./levels.js";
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
  {
    sky: ["#43556f", "#8597ab", "#bfc7bf", "#edd5ac"],
    haze: "#8e8991",
    wall: "#a6a8aa",
    lit: "#d0c7b5",
    side: "#6e7982",
    sea: "#647777",
    leaf: ["#364b45", "#4c614e", "#71805a", "#929863"],
    walk: "#817c80",
  },
];
function architecture(i) {
  const stage = route.stages[i];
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
        x: worldAt(i, n.station / stage.meters),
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
}
function footballPitch(c, x, end) {
  const left = x + 40,
    right = end - 40,
    mid = places.find((p) => p.key === "football").x;
  const paint = "#e1ddbf";
  R(c, x, 215, end - x, 58, "#647a59");
  for (let j = x; j < end; j += 112) R(c, j, 215, 56, 58, "#6d825e");
  for (let j = x; j < end; j += 154) courtFence(c, j, 181, 154);
  for (const y of [219, 269]) R(c, left, y, right - left, 1, paint);
  R(c, mid, 219, 2, 51, paint);
  c.strokeStyle = paint;
  c.lineWidth = 1.5;
  c.beginPath();
  c.ellipse(mid, 244, 32, 12, 0, 0, Math.PI * 2);
  c.stroke();
  R(c, mid - 1, 243, 3, 2, paint);
  for (const [goal, inward] of [
    [left, 1],
    [right, -1],
  ]) {
    R(c, goal, 219, 1, 51, paint);
    for (const [depth, y, height] of [
      [68, 226, 36],
      [26, 234, 20],
    ]) {
      const boundary = goal + inward * depth;
      R(c, Math.min(goal, boundary), y, depth, 1, paint);
      R(c, Math.min(goal, boundary), y + height, depth, 1, paint);
      R(c, boundary, y, 1, height, paint);
    }
    R(c, goal + inward * 48, 243, 2, 2, paint);
    const front = goal + inward * 7,
      rear = goal - inward * 14;
    const frame = "#faf0d8",
      net = "#c9d4bc";
    poly(
      c,
      [rear, 238, goal, 216, front, 235, rear + inward * 6, 256],
      "#8c9d8166",
    );
    for (let j = 0; j <= 18; j += 3) {
      const t = j / 18;
      line(
        c,
        goal + inward * 7 * t,
        216 + j,
        rear + inward * 6 * t,
        238 + j,
        net,
      );
      line(
        c,
        goal + (rear - goal) * t,
        216 + t * 22,
        front + (rear + inward * 6 - front) * t,
        235 + t * 21,
        net,
      );
    }
    line(c, goal, 216, rear, 238, frame, 2);
    line(c, front, 235, rear + inward * 6, 256, frame, 2);
    line(c, goal, 216, front, 235, frame, 2);
    R(c, goal, 216, 2, 22, frame);
    R(c, front, 235, 2, 22, frame);
  }
  // A spare ball by the touchline, outside the fighting lane.
  R(c, mid + 81, 213, 6, 4, "#e9e4cb");
  R(c, mid + 83, 214, 2, 2, "#3b4545");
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
function stairwell(c, level, x, end) {
  const span = end - x;
  R(c, x, 0, span, 210, "#d4c8ac");
  R(c, x, 102, span, 100, "#779793");
  R(c, x, 100, span, 3, "#b7c4ae");
  R(c, x, 194, span, 14, "#496463");
  R(c, x, 208, span, 74, "#ad9b89");
  for (let y = 211; y < H; y += 12) {
    R(c, x, y, span, 1, "#857c77");
    for (let j = x + ((y - 211) % 24 ? 15 : 0); j < end; j += 32)
      R(c, j, y, 1, 12, "#988a80");
  }
  for (let j = x + 18; j < end; j += 280) {
    R(c, j, 8, 147, 2, "#aea994");
    R(c, j + 13, 11, 78, 5, "#5f6863");
    R(c, j + 16, 12, 72, 2, "#ffefcc");
    R(c, j + 2, 111, 43, 90, "#545f5d");
    R(c, j + 5, 114, 37, 87, "#8d9a8c");
    R(c, j + 23, 115, 1, 86, "#4e615e");
    R(c, j + 46, 152, 4, 10, "#4d5e5b");
    R(c, j + 11, 105, 25, 4, "#6c7064");
    for (let k = 0; k < 12; k++) {
      const tx = j + 80 + k * 3,
        ty = 201 - k * 3;
      R(c, tx, ty, 4, 204 - ty, "#887d71");
      R(c, tx, ty, 4, 2, "#ece0c4");
      if (k % 3 === 0) R(c, tx, ty - 19, 2, 19, "#546966");
    }
    line(c, j + 80, 182, j + 115, 147, "#6a5950", 3);
    for (let k = 0; k < 8; k++) {
      const bx = j + 152 + (k % 4) * 10,
        by = 168 + Math.floor(k / 4) * 11;
      R(c, bx, by, 9, 10, "#647774");
      R(c, bx + 1, by + 2, 6, 1, "#303f42");
    }
  }
  for (const w of level.waves.flatMap((w) => w.windows || [])) {
    R(c, w - 39, 61, 78, 71, "#6a6e63");
    R(c, w - 36, 64, 72, 65, "#e7d8bb");
    R(c, w - 32, 68, 64, 57, "#93afb7");
    for (let i = 0; i < 4; i++) {
      R(c, w - 32 + i * 16, 91 + (i % 2) * 7, 16, 34 - (i % 2) * 7, "#a39696");
      for (let k = 0; k < 4; k++)
        R(c, w - 30 + i * 16 + k * 3, 99 + (i % 2) * 7, 2, 3, "#606c78");
    }
    R(c, w - 32, 118, 64, 7, "#6c8273");
    R(c, w - 13, 66, 4, 61, "#e5dbbf");
    poly(c, [w + 32, 66, w + 45, 59, w + 45, 119, w + 32, 128], "#7d8985");
    line(c, w + 33, 66, w + 45, 59, "#eee2c7", 2);
    R(c, w + 43, 60, 2, 59, "#d7d1bd");
    R(c, w - 42, 129, 85, 5, "#e8dac0");
    R(c, w - 40, 134, 80, 2, "#6e7770");
    for (let j = 0; j < 10; j++) R(c, w - 26 + j * 5, 164, 4, 24, "#b2b2a3");
  }
  R(c, x, 0, 9, 209, "#5c6260");
  R(c, x + 9, 3, 3, 205, "#f1dec3");
  R(c, x + 15, 74, 73, 15, "#344e59");
  c.fillStyle = "#f0e4c7";
  c.font = "bold 8px monospace";
  c.fillText("ГОЛОВАНОВА 13", x + 21, 84);
}
function parkLawn(c, x, end, rnd) {
  R(c, x, 117, end - x, 91, "#77866c");
  for (let j = x; j < end + 32; j += 16)
    tree(c, j, 149, 22 + rnd() * 18, Math.floor(rnd() * 1e8), palettes[2]);
  poly(c, [x, 189, end, 162, end, 168, x, 201], "#b5aa91");
  for (let j = x + 18; j < end; j += 113) {
    tree(c, j, 201, 36 + rnd() * 28, Math.floor(rnd() * 1e8), palettes[2]);
    for (let k = 0; k < 30; k++)
      R(c, j + rnd() * 108, 166 + rnd() * 33, 2, 1, "#9aa079");
  }
  R(c, x, 208, end - x, 74, "#a6998b");
  for (let y = 215; y < H; y += 10) {
    R(c, x, y, end - x, 1, "#8d827a");
    for (let j = x + (y % 20 ? 5 : 15); j < end; j += 22)
      R(c, j, y, 1, 9, "#9c9085");
  }
}
function fountain(c, x, y) {
  c.fillStyle = "#555f68";
  c.beginPath();
  c.ellipse(x, y, 62, 9, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#94b1b4";
  c.beginPath();
  c.ellipse(x, y - 3, 60, 7, 0, 0, Math.PI * 2);
  c.fill();
  for (const offset of [-36, -20, 0, 20, 36]) {
    const height = 40 - Math.abs(offset) * 0.6;
    for (let k = 0; k < 20; k++) {
      const t = k / 19;
      R(
        c,
        x + offset * t,
        y - 5 - 4 * t * (1 - t) * height,
        2,
        2,
        k % 4 ? "#b9d5cc" : "#edf1cf",
      );
    }
  }
}
function pondTerrace(c, x) {
  for (const j of [0, 98]) pergola(c, x + j, 204);
  c.fillStyle = "#544e50";
  c.beginPath();
  c.ellipse(x + 72, 207, 17, 3, 0, 0, Math.PI * 2);
  c.fill();
  for (const j of [-9, 8])
    line(c, x + 72 + j, 197, x + 72 + j * 1.3, 207, "#454c51", 2);
  c.fillStyle = "#b1a08c";
  c.beginPath();
  c.ellipse(x + 72, 196, 17, 3, 0, 0, Math.PI * 2);
  c.fill();
  for (const j of [-17, 13]) R(c, x + 72 + j, 201, 8, 2, "#796d62");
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
    if (scene === "parking") {
      R(c, x, 218, span, 54, "#78768099");
      for (let j = x + 14; j < end; j += 88) {
        line(c, j, 223, j - 8, 239, "#d3c7ac");
        R(c, j - 8, 239, 29, 1, "#d3c7ac");
      }
      for (let j = x + 75; j < end; j += 370) {
        R(c, j, 181, 49, 2, "#cbbeb2");
        R(c, j + 2, 183, 2, 22, "#595866");
        R(c, j + 42, 183, 2, 22, "#595866");
        bench(c, j + 8, 204);
      }
    }
    if (scene === "landing") stairwell(c, level, x, end);
    if (scene === "boulevard") {
      for (let j = x + 15; j < end; j += 143) {
        tree(c, j, 202, 38, rnd() * 1e8, palettes[0]);
        bench(c, j + 34, 207);
      }
      R(c, x, 212, span, 60, "#a5978c");
      for (let j = x; j < end; j += 28)
        for (let y = 218; y < 272; y += 12)
          R(c, j + (y % 24), y, 17, 1, "#c2b2a0");
    }
    if (scene === "parkGate" || scene === "avenue") parkLawn(c, x, end, rnd);
    if (scene === "parkGate") {
      R(c, x + 165, 157, 107, 26, "#555e5c");
      R(c, x + 169, 160, 99, 20, "#ddd8be");
      c.fillStyle = "#4e6560";
      c.font = "bold 8px monospace";
      c.fillText("ПАРК 850-ЛЕТИЯ", x + 183, 173);
      for (const col of [x + 168, x + 265]) R(c, col, 183, 4, 19, "#565a55");
    }
    if (scene === "football") footballPitch(c, x, end);
    if (["shore", "boardwalk", "pier"].includes(scene)) {
      if (scene === "shore" || scene === "pier") {
        for (let j = x + 235; j < end - 160; j += 675) pondTerrace(c, j);
      }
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
    if (scene === "avenue") fountain(c, fountainX, 198);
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

function makeBackdrop(i, seed) {
  const p = palettes[i],
    canvas = document.createElement("canvas"),
    world = LEVELS[i].length;
  canvas.width = world + W;
  canvas.height = H;
  let c = canvas.getContext("2d"),
    bankFront;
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
  for (let j = 220; j < full && i === 0; j += i === 1 ? 1800 : 950) {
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
      const xx = worldAt(i, f.landmark.position),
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
  if (i === 1 || i === 2) {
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
    for (let x = 0; x < full; x += 5) {
      const profile = waterDistances(i, x);
      if (!profile) continue;
      const near = limit(201 - profile.near * 0.24, 181, 201);
      const far = limit(near - 14 - profile.width * 0.29, bank, 169);
      R(c, x, bank, 5, far - bank, "#748774");
      R(c, x, far, 5, 2, "#c1bc98");
      R(c, x, near, 5, 205 - near, "#73816a");
      R(c, x, near, 5, 2, "#c3b69d");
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
  if (i === 2) {
    bankFront = document.createElement("canvas");
    bankFront.width = full;
    bankFront.height = H;
    c = bankFront.getContext("2d");
    c.imageSmoothingEnabled = false;
  }
  R(c, 0, 205, full, 77, p.walk);
  R(c, 0, 202, full, 3, "#e4ac92");
  R(c, 0, 206, full, 2, "#5d5364");
  if (i === 1 || i === 2) railing(c, 0, 188, full);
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
    for (const x of [4050]) {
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
  if (LEVELS[i].ride) schoolBlock(c, full);
  drawBusinesses(
    c,
    LEVELS[i],
    seed,
    i === 2
      ? [215, fountainX, 4080]
      : route.landmarks.map((l) => worldAt(0, l.position)),
  );

  if (i === 0) {
    for (const l of route.landmarks) {
      const x = Math.round(worldAt(i, l.position)),
        text =
          l.id === "34321753"
            ? "школа 1147"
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
  if (LEVELS[i].ride) schoolRooms(c, full);
  return { canvas, bankFront };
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
function motorbike(c, paint, spin) {
  for (const x of [-17, 18]) {
    for (const [radius, col] of [
      [8, INK],
      [5, "#8d9aa1"],
      [2, "#424657"],
    ]) {
      c.beginPath();
      c.arc(x, -7, radius, 0, Math.PI * 2);
      c.fillStyle = col;
      c.fill();
    }
    line(c, x, -7, x + 3 * Math.cos(spin), -7 + 3 * Math.sin(spin), "#e5d8bd");
  }
  poly(
    c,
    [-21, -15, -12, -18, -4, -14, 8, -21, 14, -18, 9, -11, -1, -7, -11, -10],
    INK,
  );
  poly(
    c,
    [-18, -15, -10, -16, -2, -12, 3, -15, 9, -15, 4, -10, -6, -10],
    paint,
  );
  poly(c, [1, -17, 8, -21, 13, -19, 10, -15, 2, -14], paint);
  R(c, -13, -19, 12, 3, INK);
  R(c, -4, -12, 6, 4, "#909398");
  line(c, 11, -20, 18, -7, "#c1b9ad", 2);
  line(c, 8, -23, 14, -23, INK, 2);
  R(c, 14, -20, 4, 3, "#ffdda0");
  R(c, -21, -16, 4, 2, "#ed8159");
  R(c, -18, -8, 15, 2, "#c4bdb0");
}
function musician(c, p, t, riding) {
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
  if (riding) {
    motorbike(c, left ? "#be5f50" : "#659ba5", p.step);
    c.translate(0, 1 + (p.lean || 0));
    poly(
      c,
      [-7, -20, 3, -20, 9, -15, 5, -8, 1, -9, 2, -14, -6, -14],
      "#40495b",
    );
    R(c, 1, -9, 8, 3, INK);
  } else {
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
  }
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
function pedestrians(c, s, cam) {
  const level = s.level,
    time = s.time;
  const coats = ["#a78578", "#879799", "#88788b", "#afa083"];
  const skin = ["#e2bfa1", "#c99b79", "#b88766", "#d9ad89"];
  const first = Math.max(0, Math.floor((cam - 190) / 235));
  const last = Math.floor((cam + W + 170) / 235);
  for (let n = first; n <= last; n++) {
    const variant = (n * 3 + level) % 4;
    const center = 119 + n * 235;
    if (
      center > LEVELS[level].length - 90 ||
      (LEVELS[level].ride && center > SCHOOL.door - 120)
    )
      break;
    const dog = s.dogs.find((d) => d.walker === n);
    const { x, y, dir, stride } = dog
      ? dogOwner(level, dog, time)
      : walkerPosition(level, n, time);
    if (dog?.mode === "walk" && Number.isFinite(dog.x)) {
      line(c, x + dir * 2, y - 10, (x + dog.x) / 2, y - 5, "#57464a");
      line(c, (x + dog.x) / 2, y - 5, dog.x, dog.y - 7, "#57464a");
    }
    c.save();
    c.translate(Math.round(x), y);
    c.scale(dir, 1);
    R(c, -7, 0, 13, 2, "#48434c44");
    for (const leg of [-1, 1]) {
      const toe = leg * (2 + stride * 2);
      line(c, leg * 2, -8, toe, -2, "#535666", 2);
      R(c, toe, -1, 4, 2, "#494854");
    }
    c.translate(0, Math.round(Math.abs(stride)));
    R(c, -4, -19, 8, variant === 2 ? 14 : 11, coats[variant]);
    R(c, -3, -25, 6, 6, skin[variant]);
    R(c, 2, -23, 2, 2, skin[variant]);
    R(c, -4, -26, 7, 3, variant === 2 ? "#d2c4b3" : "#665b55");
    if (variant === 1) R(c, -4, -26, 9, 2, "#697780");
    if (variant === 0 || variant === 3) R(c, -6, -11, 5, 6, "#82715e");
    line(c, 0, -17, -stride * 3, -11, coats[variant], 2);
    R(c, -stride * 3, -10, 2, 2, skin[variant]);
    c.restore();
  }
}
function dogSprite(c, d, time) {
  c.save();
  const running = d.mode === "rush" || d.mode === "return";
  const stride =
    Math.sin(time * (running ? 20 : 9) + d.walker) * (running ? 4 : 2);
  c.translate(Math.round(d.x), Math.round(d.y));
  c.scale(d.dir, 1);
  R(c, -10, 0, 21, 2, "#302d3b55");
  const coat = d.walker % 2 ? "#b98058" : "#c19b77";
  for (const leg of [-1, 1]) {
    line(c, leg * 5, -5, leg * (6 + stride), -1, INK, 2);
    line(c, leg * 3, -5, leg * (4 - stride), -1, coat, 2);
  }
  poly(
    c,
    [
      -8, -9, -4, -11, 4, -9, 7, -14, 9, -16, 11, -12, 15, -10, 14, -7, 9, -7,
      6, -3, -6, -4, -9, -7, -13, -11, -13, -14,
    ],
    INK,
  );
  poly(
    c,
    [-7, -8, -3, -10, 4, -8, 7, -12, 10, -12, 13, -10, 10, -9, 6, -5, -5, -5],
    coat,
  );
  R(c, 5, -10, 2, 4, "#a03e48");
  R(c, 10, -12, 2, 1, "#fcf2dc");
  if (d.mode === "bark") {
    R(c, 16, -18, 2, 4, "#fff0a9");
    R(c, 16, -12, 2, 2, "#fff0a9");
  }
  c.restore();
}
function motorboat(c, b, time, rider) {
  c.save();
  c.translate(Math.round(b.x), Math.round(b.y + Math.sin(time * 9)));
  c.scale(b.dir, 1);
  for (let n = 0; n < 6; n++) {
    const d = (time * 66 + n * 9) % 55;
    R(c, -32 - d, 1 + (n % 3), 16 - d * 0.18, 1, "#c8e4e1");
  }
  R(c, -31, -8, 7, 10, INK);
  R(c, -30, -7, 5, 5, "#758397");
  poly(c, [-31, -8, 17, -8, 37, -13, 30, -3, 19, 2, -24, 2], INK);
  poly(c, [-29, -7, 17, -7, 34, -11, 28, -4, 17, -1, -24, -1], "#cbdbe0");
  poly(c, [-26, -4, 16, -4, 30, -8, 27, -5, 16, -2, -23, -2], "#a54251");
  poly(c, [3, -8, 7, -20, 16, -20, 22, -9], INK);
  poly(c, [6, -10, 9, -18, 15, -18, 19, -10], "#84b7c8");
  line(c, -21, -9, -21, -14, "#adc3c9");
  line(c, -21, -14, 0, -14, "#adc3c9");
  if (rider) {
    c.save();
    c.translate(-8, -7);
    c.scale(0.73, 0.73);
    enemy(c, { ...rider, x: 0, y: 0, face: 1 }, 2);
    c.restore();
  }
  c.restore();
}
function fishSprite(c, e) {
  if (e.fishTime < -0.65) return;
  c.save();
  c.translate(Math.round(e.x), Math.round(e.y - e.z));
  if (e.fishTime < 0 && !e.hopping) {
    for (let i = 0; i < 2; i++) {
      const r = 3 + ((0.65 + e.fishTime + i * 0.28) % 0.58) * 27;
      c.strokeStyle = i ? "#dce9cf" : "#a6c1ba";
      c.beginPath();
      c.ellipse(0, 0, r, r / 4, 0, 0, Math.PI * 2);
      c.stroke();
    }
  } else {
    c.scale(e.face, 1);
    c.rotate(
      e.fishTime < 0.74
        ? (e.fishTime - 0.37) * 1.8
        : Math.sin(e.fishTime * 15) * 0.17,
    );
    poly(
      c,
      [
        -14, -12, -5, -9, 2, -15, 5, -10, 10, -9, 15, -5, 12, -2, 4, 1, -5, -1,
        -9, -5, -15, -2,
      ],
      INK,
    );
    poly(c, [-13, -10, -6, -7, -9, -5, -13, -4], "#d98764");
    poly(c, [-7, -6, -2, -10, 7, -9, 13, -5, 8, -2, 0, -1, -5, -3], "#81bbb1");
    R(c, -2, -4, 10, 2, "#e9d7ad");
    R(c, 0, -12, 4, 3, "#e6a374");
    R(c, 8, -8, 3, 3, "#fbe3b4");
    R(c, 9, -8, 2, 2, INK);
    if (e.fishTime >= 0 && e.fishTime < 0.38) {
      const size = 2 + Math.floor(8 * e.fishTime);
      R(c, 11, -6, size + 2, 4, "#3798b7");
      R(c, 13, -6, size, 2, "#ddffff");
    }
  }
  c.restore();
}
function mothSprite(c, e) {
  const perched = e.flight === "ground";
  const flap = Math.round(Math.sin(e.step * 2) * 5);
  c.save();
  c.translate(Math.round(e.x), Math.round(e.y - e.z));
  if (e.hit > 0.08) c.filter = "brightness(1.65)";
  // The two coils are exposed when the tape wings fold on the path.
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    if (perched) {
      poly(c, [3, -14, 8, -16, 13, -5, 12, -2, 5, -5], INK);
      poly(c, [5, -13, 8, -14, 11, -5, 7, -7], "#a68eb4");
      line(c, 4, -3, 8, 0, "#e8ce9c", 2);
    } else {
      poly(
        c,
        [
          3,
          -11,
          11,
          -21 - flap,
          23,
          -23 - flap,
          21,
          -13,
          15,
          -10,
          19,
          -7,
          12,
          -4,
          4,
          -6,
        ],
        INK,
      );
      poly(
        c,
        [5, -11, 12, -19 - flap, 21, -21 - flap, 18, -14, 11, -10],
        "#b6a8d4",
      );
      poly(c, [6, -9, 12, -12, 15, -8, 11, -6], "#cf966d");
      line(c, 12, -16 - flap, 17, -18 - flap, "#eae3cd", 2);
    }
    line(c, 2, -14, 6, -19, INK, 2);
    R(c, 6, -20, 2, 2, "#eec88c");
    c.restore();
  }
  R(c, -7, -14, 14, 10, INK);
  R(c, -6, -13, 12, 7, perched ? "#f2bd73" : "#a58a9e");
  for (const x of [-4, 2]) {
    R(c, x, -11, 3, 3, INK);
    R(c, x + 1, -10, 1, 1, "#f9e4b4");
  }
  R(c, -3, -5, 6, 2, "#c4a48b");
  c.restore();
}
function enemy(c, e, i) {
  if (e.type === "fish") return fishSprite(c, e);
  if (e.type === "moth") return mothSprite(c, e);
  c.save();
  c.translate(Math.round(e.x), Math.round(e.y - (e.z || 0)));
  c.scale(e.face, 1);
  if (e.move === "crouch") c.scale(1.12, 0.76);
  if (e.move === "dash" || e.move === "rev") c.transform(1, 0, -0.24, 1, 0, 0);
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
  if (boss && i === 3) {
    poly(
      c,
      [
        -17, -10, -13, -15, -12, -27, -7, -34, 7, -34, 12, -27, 13, -15, 17,
        -10,
      ],
      INK,
    );
    poly(
      c,
      [-14, -12, -10, -16, -9, -26, -5, -31, 5, -31, 9, -26, 10, -16, 14, -12],
      "#c69c61",
    );
    R(c, -12, -14, 24, 3, "#f4cb86");
    R(c, -3, -10, 6, 5, "#875d4d");
    R(c, -7, -24, 14, 5, INK);
    R(c, -5, -23, 4, 2, glow);
    R(c, 3, -23, 3, 2, glow);
    R(c, -3, -38, 6, 5, INK);
    R(c, -10, -29, 2, 7, "#fce8a8");
    c.restore();
    return;
  }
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
  if (["cones", "roadblock", "tyres"].includes(o.kind)) {
    for (let yy = o.top + 5; yy <= y; yy += 9) {
      for (let xx = x + 4; xx < x + w; xx += 15) {
        R(c, xx - 3, yy, 9, 2, "#34364566");
        if (o.kind === "cones") {
          poly(c, [xx - 4, yy, xx, yy - 10, xx + 4, yy], "#e59a55");
          R(c, xx - 1, yy - 5, 3, 2, "#fff0cc");
          R(c, xx - 5, yy, 11, 2, INK);
        } else if (o.kind === "roadblock") {
          R(c, xx - 2, yy - 8, 13, 6, "#d6d9cb");
          line(c, xx - 1, yy - 4, xx + 3, yy - 8, "#b35748", 3);
          R(c, xx, yy - 2, 2, 4, INK);
        } else {
          R(c, xx - 4, yy - 5, 12, 6, INK);
          R(c, xx - 2, yy - 7, 9, 3, "#69737a");
          R(c, xx, yy - 6, 5, 1, INK);
        }
      }
    }
    return;
  }
  if (o.kind === "landing") {
    R(c, x, o.top - o.height, w, h, "#b3a99b");
    R(c, x, y - o.height, w, o.height, "#80796f");
    for (let j = 0; j < o.height; j += 4)
      R(c, x, y - o.height + j, w, 1, "#e3d4bb");
    return;
  }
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

function healthStation(c, b) {
  const x = b.x,
    y = b.y,
    tint = b.used ? "#9c9f99" : "#d8f0ca";
  R(c, x - 11, y - 2, 22, 3, "#383e40");
  R(c, x - 2, y - 20, 4, 18, "#6c7269");
  R(c, x - 10, y - 33, 20, 19, INK);
  R(c, x - 8, y - 31, 16, 15, b.used ? "#767b74" : "#416d59");
  R(c, x - 2, y - 29, 4, 11, tint);
  R(c, x - 6, y - 25, 12, 3, tint);
}
function comboAmp(c, a, connected) {
  const x = a.x,
    y = a.y;
  R(c, x - 19, y - 26, 37, 26, INK);
  R(c, x - 17, y - 24, 33, 21, "#54545a");
  R(c, x - 16, y - 23, 31, 4, "#c3ad8c");
  for (let i = 0; i < 5; i++) R(c, x - 14 + i * 4, y - 22, 2, 2, "#35343a");
  const lamp = connected ? "#a8fcc9" : "#f5d09a";
  for (const jack of [8, 13]) {
    R(c, x + jack - 1, y - 23, 4, 4, INK);
    R(c, x + jack, y - 22, 2, 2, lamp);
  }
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
  if (f.type === "crash") {
    const lift = (0.28 - f.t) * 38;
    c.fillStyle = "#ffcc8b";
    c.font = "bold 11px monospace";
    c.fillText("−⅓ ♥", f.x - 12, f.y - 22 - lift);
    return;
  }
  if (f.type === "charge-box" || f.type === "heal") {
    c.font = "bold 9px monospace";
    c.textAlign = "center";
    const y = Math.round(f.y - (0.95 - f.t) * 18);
    c.fillStyle = INK;
    c.fillText(
      "+" + f.amount + (f.type === "heal" ? " ♥" : " ⚡"),
      f.x + 1,
      y + 1,
    );
    c.fillStyle = "#ffecaf";
    c.fillText("+" + f.amount + (f.type === "heal" ? " ♥" : " ⚡"), f.x, y);
    c.textAlign = "left";
    return;
  }
  const frac = 1 - f.t / 0.28,
    x = f.x,
    y = f.y;
  const col =
    f.type === "spit" || f.type === "splash"
      ? "#b8edf3"
      : f.type === "hurt"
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
function concert(c, t) {
  for (let n = 0; n < 4; n++) {
    const x = 64 + 166 * n,
      swing = Math.sin(t * 1.4 + n) * 48;
    poly(
      c,
      [x - 3, 34, x + 4, 34, x + 65 + swing, 228, x - 62 + swing, 228],
      ["#8ddffb28", "#eb9ca72e", "#a693db32", "#ffc28328"][n],
    );
  }
  for (const [i, hero] of ["ch", "l"].entries()) {
    const beat = (t * 2.13 + i * 0.5) % 1;
    musician(
      c,
      {
        hero,
        hp: 100,
        x: 245 + i * 145,
        y: 213,
        z: beat < 0.3 ? Math.sin((beat / 0.3) * Math.PI) * 3 : 0,
        moving: true,
        step: t * 6,
        facing: i ? -1 : 1,
        attack: 0.1 + 0.09 * Math.sin(t * 11 + i),
      },
      t,
      false,
    );
  }
  for (let i = 0; i < 30; i++) {
    const x = 6 + i * 22,
      y = 259 + (i % 3) * 8 + Math.sin(t * 6 + i) * 2;
    const color = ["#283345", "#344456", "#453b50"][i % 3];
    R(c, x - 6, y - 5, 11, 11, color);
    R(c, x - 9, y + 6, 19, 25, color);
    line(
      c,
      x - 7,
      y + 9,
      x - 13,
      y - 4 - Math.max(0, Math.sin(t * 4 + i)) * 8,
      color,
      3,
    );
  }
}
export function renderGame(canvas, s, camera, concertTime = 0) {
  const c = canvas.getContext("2d");
  c.imageSmoothingEnabled = false;
  if (!cache[s.level] || cache[s.level].seed !== s.scenerySeed)
    cache[s.level] = {
      seed: s.scenerySeed,
      ...makeBackdrop(s.level, s.scenerySeed),
    };
  const cam =
    s.phase === "won" ? LEVELS[s.level].length - W : Math.round(camera);
  c.drawImage(cache[s.level].canvas, cam, 0, W, H, 0, 0, W, H);
  if (s.phase === "won") {
    concert(c, concertTime);
    return;
  }
  c.save();
  c.translate(-cam, 0);
  const visible = (o) =>
    o.x + (o.width || 18) >= cam - 16 && o.x <= cam + W + 16;
  const frontLayer = cache[s.level].bankFront;
  if (frontLayer) {
    const [start, end] = LEVELS[s.level].shore;
    c.save();
    c.beginPath();
    c.rect(start, 0, end - start, H);
    c.clip();
    for (const b of s.boats)
      motorboat(
        c,
        b,
        s.time,
        s.enemies.find((e) => e.boatId === b.id),
      );
    c.restore();
    c.drawImage(frontLayer, cam, 0, W, H, cam, 0, W, H);
  }
  const riding = LEVELS[s.level].ride;
  const behindFence = (e) => e.entrance?.fence && e.y < 201;
  if (riding) {
    for (const e of s.enemies) if (behindFence(e)) enemy(c, e, s.level);
    schoolFence(c, cam, W);
  }
  pedestrians(c, s, cam);
  if (riding) {
    students(c, cam, s.time);
    for (const [i, p] of s.players.entries())
      if (!p.riding) {
        c.save();
        c.translate(SCHOOL.parking - i * 28, 218 + i * 4);
        motorbike(c, i ? "#be5f50" : "#659ba5", 0);
        c.restore();
      }
  }
  for (const b of s.health) if (visible(b)) healthStation(c, b);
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
    if (s.amp.targetX) {
      const x = s.amp.targetX,
        y = 246;
      const on = s.amp.litUntil > s.time;
      R(c, x - 2, y - 24, 4, 24, "#6a625b");
      R(c, x - 9, y - 1, 18, 2, INK);
      for (const [r, color] of [
        [12, INK],
        [10, on ? "#fff2b3" : "#cfb89b"],
        [7, "#a2695f"],
        [4, on ? "#fff5d4" : "#e5ceb2"],
      ]) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(x, y - 24, r, 0, Math.PI * 2);
        c.fill();
      }
      if (on) arcs(c, x + 9, y - 24, 1, "#f3e6a5", 0.9);
    }
    comboAmp(
      c,
      s.amp,
      s.players.some((p) => p.plugged),
    );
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
    if (actor.boatId || (actor.fishTime < 0 && !actor.hopping)) continue;
    if ((actor.boss && actor.landing) || actor.entrance?.boat) {
      const a = actor.landing ?? actor.entrance;
      const x = a.landX ?? a.x,
        y = a.landY ?? a.y;
      c.strokeStyle = "#ffb175";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x, y, 21, 6, 0, 0, Math.PI * 2);
      c.stroke();
      R(c, x - 4, y, 9, 1, "#fff1be");
    }
    if (actor.move === "rev") {
      const x = Math.min(actor.x, actor.dashEnd);
      R(c, x, actor.y - 7, Math.abs(actor.dashEnd - actor.x), 14, "#db87504d");
      for (let j = x; j < x + Math.abs(actor.dashEnd - actor.x); j += 16)
        R(c, j, actor.y, 8, 2, "#ffca91");
    }
    if (actor.flight === "dive" && actor.landing) {
      const { x, y } = actor.landing;
      c.strokeStyle = "#fad38d";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x, y, 18, 6, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = "#25203755";
    c.beginPath();
    c.ellipse(actor.x, actor.y + 1, actor.boss ? 18 : 11, 3, 0, 0, Math.PI * 2);
    c.fill();
  }
  for (const item of [
    ...s.players,
    ...s.enemies,
    ...s.dogs.filter((d) => Number.isFinite(d.x) && visible(d)),
  ].sort((a, b) => a.y - b.y)) {
    if (item.hero) musician(c, item, s.time, item.riding);
    else if (item.walker != null) dogSprite(c, item, s.time);
    else if (!item.boatId && !behindFence(item)) enemy(c, item, s.level);
  }
  for (const w of s.waterShots) {
    const y = w.y - w.z;
    const trailX = (w.toX - w.fromX) * 0.075,
      trailY = (w.toY - w.fromY + w.fromZ - 7) * 0.075;
    R(c, w.x - 4, w.y, 9, 2, "#28465c68");
    line(c, w.x - trailX * 1.9, y - trailY * 1.9, w.x, y, "#76d9ef", 2);
    R(c, w.x - 4, y - 3, 8, 6, "#257591");
    R(c, w.x - 3, y - 2, 6, 4, "#8fe5f9");
    R(c, w.x - 2, y - 2, 3, 2, "#edffff");
  }
  for (const d of s.discs) {
    R(c, d.x - 7, d.y, 13, 2, "#35344355");
    R(c, d.x - 9, d.y - 18, 18, 4, INK);
    R(c, d.x - 7, d.y - 19, 14, 2, "#c1a3ce");
    R(c, d.x - 3, d.y - 17, 6, 2, "#f5d49e");
    R(c, d.x - d.dir * 12, d.y - 17, 4, 1, "#e0c3db");
  }
  for (const w of s.pulses) {
    for (let z = 0; z < (w.lane ? 4 : 8); z++)
      R(
        c,
        w.x + Math.sin(z * 1.8 + s.time * 14) * 3,
        w.lane ? w.y - 8 + z * 5 : FAR + z * 6,
        3,
        5,
        "#f8bc78",
      );
  }
  for (const f of s.fx) effect(c, f);
  c.restore();
}
