import { SCHOOL } from "./levels.js";
import { R, line, poly, rand } from "./pixel.js";

function sign(c, text, x, y, color, size = 9) {
  c.fillStyle = color;
  c.font = "bold " + size + "px sans-serif";
  c.fillText(text, x, y);
}
function shop(c, x, five) {
  const signColor = five ? "#a43d39" : "#db773a";
  R(c, x, 153, 109, 53, "#424d57");
  R(c, x + 2, 155, 105, 49, "#bab9ac");
  R(c, x - 2, 151, 113, 4, "#718188");
  R(c, x + 4, 157, 101, 13, signColor);
  if (five) {
    R(c, x + 8, 159, 12, 9, "#ebebd9");
    R(c, x + 14, 157, 6, 2, "#78a16b");
    sign(c, "5", x + 11, 167, signColor, 10);
    sign(c, "Пятёрочка", x + 25, 167, "#fff2db", 10);
  } else {
    R(c, x + 9, 159, 3, 8, "#fff4d7");
    sign(c, "ДИКСИ", x + 19, 167, "#fff4d7", 11);
  }
  for (const j of [5, 32, 59]) {
    R(c, x + j, 174, 25, 25, "#526979");
    R(c, x + j + 2, 175, 22, 3, "#a1b4b5");
    for (let k = 0; k < 4; k++) {
      R(
        c,
        x + j + 3 + k * 5,
        188 + (k % 2),
        3,
        5,
        k % 2 ? "#c19b73" : "#b7bca3",
      );
      R(c, x + j + 3 + k * 5, 195, 3, 2, "#859792");
    }
    R(c, x + j, 193, 25, 1, "#d0c6b3");
  }
  R(c, x + 85, 173, 19, 30, "#344a59");
  R(c, x + 87, 176, 14, 19, "#91a6a8");
  R(c, x + 88, 190, 2, 4, "#ded1b7");
}
function foodStall(c, x, kind) {
  const stripes = ["#b9794d", "#af737b", "#698d78"],
    labels = ["ЧУРРОС", "ПОНЧИКИ", "ЧАЙ И КОФЕ"];
  const accent = stripes[kind];
  R(c, x + 2, 173, 64, 30, "#514a4c");
  R(c, x + 5, 174, 58, 26, "#b6a283");
  R(c, x + 7, 177, 54, 16, "#4a4545");
  R(c, x + 4, 193, 60, 3, "#e2cf9f");
  poly(c, [x - 3, 175, x + 3, 166, x + 65, 166, x + 70, 175], accent);
  for (let j = 2; j < 65; j += 12) R(c, x + j, 169, 6, 6, "#e9d9ae");
  R(c, x + 4, 151, 60, 15, "#343e43");
  R(c, x + 6, 153, 56, 1, accent);
  sign(c, labels[kind], x + 9, 163, "#fff1cb", 9);
  for (let j = 0; j < 4; j++) {
    const xx = x + 9 + j * 12;
    if (kind === 0)
      for (let k = 0; k < 3; k++)
        line(c, xx + k * 2, 191, xx + 3 + k * 2, 182, "#d49a56", 2);
    else if (kind === 1) {
      R(c, xx, 186, 9, 5, "#d9a477");
      R(c, xx + 1, 185, 7, 2, "#d9959b");
      R(c, xx + 3, 187, 3, 2, "#66514d");
    } else {
      R(c, xx, 186, 6, 6, "#dedac1");
      R(c, xx + 6, 187, 2, 3, "#b9c4b2");
      R(c, xx + 2, 181, 1, 3, "#c1c0a9");
    }
  }
  for (const j of [8, 54]) R(c, x + j, 202, 6, 3, "#383e45");
}
export function drawBusinesses(c, level, seed, landmarks) {
  const random = rand((seed ?? 0) ^ 0x78565);
  let shopNumber = Math.floor(random() * 2),
    stallNumber = Math.floor(random() * 3);
  level.sections.forEach((part, i) => {
    const end = level.sections[i + 1]?.x ?? level.length;
    if (["parking", "boulevard", "schoolStreet"].includes(part.scene)) {
      for (
        let x = part.x + 65 + random() * 80;
        x + 110 < end;
        x += 260 + random() * 220
      ) {
        if (
          !level.ride &&
          landmarks.some((mark) => Math.abs(mark - (x + 55)) < 140)
        )
          continue;
        shop(c, Math.round(x), shopNumber++ % 2);
      }
    }
    if (["parkGate", "avenue", "cycle", "stage"].includes(part.scene)) {
      for (
        let x = part.x + 90 + random() * 140;
        x + 70 < end;
        x += 400 + random() * 220
      )
        if (!landmarks.some((mark) => Math.abs(mark - (x + 32)) < 96))
          foodStall(c, Math.round(x), stallNumber++ % 3);
    }
  });
}

export function schoolBlock(c, full) {
  R(c, 0, 181, full, 22, "#879078");
  for (let x = 0; x < full; x += 49) R(c, x + 4, 196, 24, 2, "#a1a17e");
  // Long glazed classroom wings, with four storeys as on the reference facade.
  for (const [x, width] of [
    [730, 350],
    [1190, 400],
  ]) {
    R(c, x + 6, 85, width, 96, "#69777e");
    R(c, x, 82, width - 7, 100, "#bfc6b9");
    R(c, x - 2, 80, width - 4, 4, "#dde0c9");
    for (let row = 0; row < 4; row++) {
      const yy = 88 + row * 22;
      R(c, x, yy + 14, width - 7, 5, row % 2 ? "#a6afa4" : "#abb5ae");
      for (let col = 7; col < width - 24; col += 28) {
        R(c, x + col, yy, 23, 13, "#e1dfc8");
        R(c, x + col + 1, yy + 1, 20, 10, "#6b8190");
        R(c, x + col + 2, yy + 2, 7, 3, "#a9b7b6");
        R(c, x + col + 12, yy + 1, 2, 11, "#c3c8ba");
      }
    }
  }
  R(c, 1465, 141, 110, 63, "#606f77");
  R(c, 1471, 162, 97, 42, "#a7bbb9");
  for (const x of [1476, 1521]) {
    R(c, x, 164, 42, 40, "#354c58");
    R(c, x + 3, 167, 36, 25, "#80a3ae");
    R(c, x + 32, 183, 2, 9, "#d0ccbc");
  }
  R(c, 1460, 140, 115, 5, "#455d70");
  sign(c, "школа 1147", 1482, 156, "#f3f6ed", 11);
  R(c, 0, 208, full, 74, "#666b72");
  R(c, 0, 209, full, 3, "#d4c6a6");
  for (let x = 0; x < full; x += 45) {
    R(c, x, 243, 22, 2, "#d7cead");
    R(c, x + 10, 270, 28, 1, "#afb1aa");
  }
}
export function schoolFence(c, cam, w) {
  const start = Math.floor(cam / 32) * 32;
  for (
    let x = start;
    x < Math.min(cam + w + 32, SCHOOL.parking - 55);
    x += 32
  ) {
    for (let k = 0; k < 32; k += 6) R(c, x + k, 173, 2, 29, "#496964");
    R(c, x, 171, 32, 3, "#374f51");
    R(c, x, 191, 32, 2, "#57746d");
    R(c, x, 168, 3, 36, "#344b4e");
    R(c, x, 168, 3, 2, "#aad1b0");
  }
}

export function schoolRooms(c, end) {
  const { door, hall } = SCHOOL;
  // A side-on cutaway joins the doorway and the stage in one scrolling view.
  R(c, door, 0, hall - door, 210, "#c2d0cf");
  R(c, door, 0, hall - door, 34, "#708591");
  R(c, door, 36, hall - door, 3, "#e4e8de");
  R(c, door, 130, hall - door, 78, "#82a3a2");
  R(c, door, 137, hall - door, 3, "#ece2c8");
  R(c, door, 202, hall - door, 8, "#546c72");
  R(c, door, 210, hall - door, 72, "#a2a6a1");
  for (let x = door; x < hall; x += 46) line(c, x, 210, x - 22, 282, "#8b9493");
  for (const y of [224, 247, 274]) R(c, door, y, hall - door, 1, "#d7d7c8");
  for (let x = door + 27, n = 0; x + 128 < hall; x += 210, n++) {
    R(c, x + 36, 18, 85, 4, "#647581");
    R(c, x + 38, 21, 81, 3, "#fff4cd");
    R(c, x, 62, 55, 141, "#52666c");
    R(c, x + 3, 65, 49, 135, "#a77d66");
    R(c, x + 9, 74, 35, 37, "#577481");
    R(c, x + 12, 76, 29, 30, "#b9ced0");
    R(c, x + 40, 140, 7, 3, "#e2d7b5");
    sign(c, String(201 + n), x + 16, 131, "#f7edcf", 9);
    if (n % 2 === 0) {
      R(c, x + 75, 73, 94, 49, "#756154");
      R(c, x + 78, 76, 88, 43, "#ab9077");
      for (let k = 0; k < 5; k++) {
        const xx = x + 82 + k * 16,
          yy = 82 + (k % 2) * 5;
        R(c, xx, yy, 12, 21, k % 2 ? "#e0ddca" : "#b4cfcc");
        R(c, xx + 2, yy + 4, 8, 1, "#7d9293");
      }
    } else {
      for (let k = 0; k < 4; k++) {
        const xx = x + 70 + k * 23;
        R(c, xx, 99, 22, 101, "#596f79");
        R(c, xx + 2, 102, 18, 95, k % 2 ? "#7995a0" : "#8a9fa4");
        for (let j = 0; j < 3; j++) R(c, xx + 6, 108 + j * 3, 10, 1, "#526975");
        R(c, xx + 14, 143, 2, 7, "#d5c7ae");
      }
    }
  }
  R(c, door - 4, 0, 9, 209, "#405561");
  R(c, hall - 88, 67, 80, 137, "#536570");
  R(c, hall - 84, 72, 72, 132, "#936c59");
  R(c, hall - 50, 73, 3, 131, "#4b4e4d");
  R(c, hall - 80, 48, 73, 15, "#2d5363");
  sign(c, "АКТОВЫЙ ЗАЛ", hall - 76, 59, "#ebeee4", 9);
  R(c, hall, 0, end - hall, 222, "#20283c");
  R(c, hall, 0, end - hall, 21, "#151b2c");
  for (let x = hall; x < end; x += 19) {
    R(c, x, 22, 18, 157, "#673745");
    R(c, x + 3, 22, 8, 155, "#854654");
    R(c, x + 12, 22, 4, 155, "#502f40");
  }
  R(c, hall, 178, end - hall, 104, "#ad8068");
  for (let y = 182; y < 282; y += 12) {
    R(c, hall, y, end - hall, 1, "#72565a");
    for (let x = hall + (y % 24 ? 10 : 50); x < end; x += 95)
      R(c, x, y, 1, 12, "#846660");
  }
  for (let x = hall + 36; x < end; x += 178) {
    R(c, x, 20, 3, 9, "#747b82");
    R(c, x - 4, 28, 13, 8, "#525e70");
    R(c, x - 2, 35, 9, 3, "#e3d2a6");
  }
  for (const x of [hall + 40, end - 693, end - 437]) {
    R(c, x, 137, 33, 43, "#222b3b");
    for (const y of [146, 165]) {
      R(c, x + 8, y - 5, 16, 13, "#526271");
      R(c, x + 12, y - 2, 8, 7, "#27313e");
    }
  }
  for (const x of [hall, hall + 5]) R(c, x, 0, 4, 198, "#3d3546");
}
export function students(c, cam, time) {
  for (let n = 0; n < 12; n++) {
    const center = SCHOOL.door + 67 + n * 128;
    const phase = (time * 18 + n * 39) % 140;
    const dir = phase < 70 ? 1 : -1;
    const x = center + (dir > 0 ? phase : 140 - phase) - 35,
      y = 209 + (n % 3) * 2;
    if (x < cam - 18 || x > cam + 656) continue;
    c.save();
    c.translate(Math.round(x), y);
    c.scale(dir, 1);
    const gait = Math.sin(time * 6 + n) * 2;
    const jacket = ["#47788b", "#985866", "#a17e60", "#697ca0"][n % 4];
    for (const leg of [-1, 1])
      line(c, leg * 2, -7, leg * (2 + gait), 0, "#38495b", 2);
    R(c, -4, -18, 8, 11, jacket);
    R(c, -6, -17, 4, 9, "#b49758");
    R(c, -3, -24, 6, 6, "#d2a68e");
    R(c, -4, -25, 7, 3, n % 2 ? "#51434b" : "#947159");
    R(c, 1, -15, 4, 6, "#e2dcca");
    c.restore();
  }
}
