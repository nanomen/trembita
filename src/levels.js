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
    health: [box(1060, 245), box(2480, 247), box(3860, 249)],
    sections: [
      { x: 0, name: "Дворовые проезды", scene: "parking" },
      { x: 1280, name: "Новочеркасский бульвар", scene: "boulevard" },
      { x: 2820, name: "Футбольная площадка", scene: "football" },
      {
        x: 3340,
        name: "Голованова, 13 · Лестничная площадка",
        scene: "landing",
      },
    ],
    waves: [
      encounter(255, "tape"),
      encounter(590, "vinyl"),
      encounter(935, "flank"),
      encounter(1295, "amp", "tape"),
      encounter(1650, "tape"),
      encounter(2010, "vinyl", "flank"),
      encounter(2360, "amp"),
      encounter(2710, "tape", "vinyl"),
      encounter(3055, "flank"),
      { ...encounter(3400, "amp", "vinyl"), windows: [3495, 3590] },
      { ...encounter(3695, "tape"), windows: [3810] },
      encounter(3940, "boss"),
    ],
    terrain: [
      prop("car", 685, 71, 216, 242, 23),
      prop("car", 806, 75, 250, 272, 23),
      prop("rail", 1420, 12, 216, 272, 15),
      prop("rail", 2140, 13, 239, 272, 15),
      prop("car", 2580, 74, 216, 246, 24),
      prop("case", 3025, 32, 249, 272, 19),
      prop("landing", 3675, 54, 216, 248, 14),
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
    health: [box(1120, 245), box(2485, 246), box(4210, 250)],
    sections: [
      { x: 0, name: "Аллея у воды", scene: "shore" },
      { x: 1250, name: "Дощатый настил", scene: "boardwalk" },
      { x: 3010, name: "Причал у беседок", scene: "pier" },
    ],
    waves: [
      encounter(245, "vinyl"),
      encounter(570, "fish"),
      encounter(910, "tape", "flank"),
      encounter(1250, "fish"),
      encounter(1590, "amp"),
      encounter(1950, "vinyl"),
      encounter(2280, "fish", "tape"),
      encounter(2625, "flank"),
      encounter(2980, "vinyl", "amp"),
      encounter(3315, "fish"),
      encounter(3660, "tape", "vinyl"),
      encounter(4010, "flank", "fish"),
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
    health: [box(1180, 245), box(2740, 246), box(4730, 248)],
    sections: [
      { x: 0, name: "Вход в парк", scene: "parkGate" },
      { x: 1040, name: "Аллея у фонтана", scene: "avenue" },
      { x: 3180, name: "Велодорожка на набережной", scene: "cycle" },
      { x: 4350, name: "Концертная площадка", scene: "stage" },
    ],
    waves: [
      encounter(260, "tape"),
      encounter(605, "flank"),
      encounter(945, "vinyl", "flank"),
      encounter(1290, "vinyl"),
      encounter(1625, "amp"),
      encounter(1970, "tape", "vinyl"),
      encounter(2310, "vinyl"),
      encounter(2650, "flank", "amp"),
      encounter(2990, "tape"),
      encounter(3350, "fish"),
      encounter(3710, "flank", "fish"),
      encounter(4070, "fish", "vinyl"),
      encounter(4440, "tape", "amp"),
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
