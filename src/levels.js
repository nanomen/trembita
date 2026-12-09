// Coordinates are in the side-scrolling world. The walking strip spans y=222…265.
const encounter = (x, ...foes) => ({ x, foes });
const box = (x, y) => ({ x, y });
const prop = (kind, x, width, top, bottom, height = 0) => ({
  kind,
  x,
  width,
  top,
  bottom,
  height,
});

export const LEVELS = [
  {
    title: "Улица Маршала Голованова",
    short: "Дворы Голованова",
    boss: "Фузз",
    asset: "golovanova",
    length: 4200,
    sections: [
      { x: 0, name: "Дворовые проезды", scene: "parking" },
      { x: 1350, name: "Спортплощадка", scene: "court" },
      { x: 2640, name: "Гаражный ряд", scene: "garages" },
    ],
    waves: [
      encounter(365, "tape", "tape"),
      encounter(1030, "vinyl"),
      encounter(1740, "amp", "tape", "flank"),
      encounter(2440, "vinyl", "tape"),
      encounter(3270, "amp", "vinyl", "flank"),
      encounter(3940, "boss"),
    ],
    terrain: [
      prop("car", 685, 71, 216, 242, 23),
      prop("car", 806, 75, 250, 272, 23),
      prop("rail", 1420, 12, 216, 272, 15),
      prop("rail", 2140, 13, 239, 272, 15),
      prop("car", 2900, 74, 216, 246, 24),
      prop("case", 3025, 32, 249, 272, 19),
      prop("rail", 3675, 14, 216, 272, 16),
    ],
    boxes: [
      box(228, 246),
      box(781, 256),
      box(1585, 232),
      box(2270, 256),
      box(3135, 232),
      box(3825, 245),
    ],
  },
  {
    title: "Западные Марьинские пруды",
    short: "Марьинские пруды",
    boss: "Плёночник",
    asset: "ponds",
    length: 4650,
    sections: [
      { x: 0, name: "Аллея у воды", scene: "shore" },
      { x: 1250, name: "Дощатый настил", scene: "boardwalk" },
      { x: 3010, name: "Причал у беседок", scene: "pier" },
    ],
    waves: [
      encounter(330, "vinyl"),
      encounter(945, "tape", "flank"),
      encounter(1680, "vinyl", "amp"),
      encounter(2420, "tape", "flank", "vinyl"),
      encounter(3170, "vinyl", "vinyl"),
      encounter(3790, "amp", "tape", "flank"),
      encounter(4390, "boss"),
    ],
    terrain: [
      prop("gap", 690, 29, 216, 242),
      prop("gap", 1365, 26, 216, 272),
      prop("gap", 1985, 46, 241, 272),
      prop("gap", 2115, 40, 216, 243),
      prop("gap", 2815, 38, 216, 272),
      prop("gap", 3530, 49, 216, 243),
      prop("gap", 4165, 30, 216, 272),
    ],
    boxes: [
      box(210, 245),
      box(760, 254),
      box(1460, 232),
      box(2215, 257),
      box(2940, 246),
      box(3650, 257),
      box(4295, 239),
    ],
  },
  {
    title: "Парк 850-летия Москвы",
    short: "Парк 850-летия",
    boss: "Глушитель",
    asset: "park",
    length: 5100,
    sections: [
      { x: 0, name: "Велодорожка", scene: "cycle" },
      { x: 1520, name: "Аллея павильонов", scene: "avenue" },
      { x: 3200, name: "Концертная площадка", scene: "stage" },
    ],
    waves: [
      encounter(370, "tape", "vinyl"),
      encounter(1050, "amp", "flank"),
      encounter(1770, "vinyl", "vinyl"),
      encounter(2480, "tape", "amp", "flank"),
      encounter(3300, "vinyl", "tape", "flank"),
      encounter(4050, "amp", "vinyl", "amp"),
      encounter(4840, "boss"),
    ],
    terrain: [
      prop("case", 710, 35, 216, 245, 19),
      prop("case", 825, 31, 248, 272, 17),
      prop("soundcheck", 1420, 65, 216, 252),
      prop("soundcheck", 2120, 59, 237, 272),
      prop("case", 2250, 31, 216, 241, 20),
      prop("soundcheck", 2910, 66, 216, 272),
      prop("soundcheck", 3660, 64, 216, 247),
      prop("soundcheck", 3770, 62, 245, 272),
      prop("soundcheck", 4510, 73, 216, 272),
    ],
    boxes: [
      box(220, 249),
      box(890, 237),
      box(1498, 259),
      box(2335, 253),
      box(3060, 236),
      box(3890, 245),
      box(4660, 253),
    ],
  },
];

export function sectionAt(level, x) {
  for (let i = level.sections.length - 1; i > 0; i--)
    if (x >= level.sections[i].x) return level.sections[i];
  return level.sections[0];
}

// The same clock drives the floor warning, its sound burst and the damage window.
export function speakerPhase(terrain, time) {
  const t = (time + terrain.x * 0.003) % 3.2;
  return t < 0.9 ? "warning" : t < 1.28 ? "burst" : "quiet";
}
