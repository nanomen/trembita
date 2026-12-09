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
    [1200, 655],
    [1910, 700],
    [2660, 510],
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
  R(c, 1510, 150, 109, 29, "#798c8e");
  R(c, 1504, 146, 120, 5, "#546b75");
  sign(c, "ШКОЛА № 2087", 1518, 162, "#f4ebd1", 10);
  sign(c, "КОРПУС 4", 1536, 174, "#e2d5b8", 8);
  for (let x = 3260; x < full; x += 390) {
    R(c, x, 153, 118, 23, "#3b4853");
    R(c, x, 154, 118, 2, "#c6a16f");
    sign(c, "КОНЦЕРТ НА БИС", x + 13, 169, "#f2dfad", 10);
  }
  R(c, 0, 208, full, 74, "#666b72");
  R(c, 0, 209, full, 3, "#d4c6a6");
  for (let x = 0; x < full; x += 45) {
    R(c, x, 243, 22, 2, "#d7cead");
    R(c, x + 10, 270, 28, 1, "#afb1aa");
  }
}
export function schoolFence(c, cam, w) {
  const start = Math.floor(cam / 32) * 32;
  for (let x = start; x < cam + w + 32; x += 32) {
    for (let k = 0; k < 32; k += 6) R(c, x + k, 173, 2, 29, "#496964");
    R(c, x, 171, 32, 3, "#374f51");
    R(c, x, 191, 32, 2, "#57746d");
    R(c, x, 168, 3, 36, "#344b4e");
    R(c, x, 168, 3, 2, "#aad1b0");
  }
}
