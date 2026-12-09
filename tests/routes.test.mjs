import test from "node:test";
import assert from "node:assert/strict";
import { LEVELS, addPlayer, newGame, resetLevel, tick } from "../src/world.js";
import { speakerPhase } from "../src/levels.js";
const dt = 1 / 40;

test("Бокс делится корректно между игроками и возвращается при перезапуске", () => {
  const s = newGame(),
    full = addPlayer(s, "ch", "ch"),
    other = addPlayer(s, "l", "l");
  const initial = s.boxes.length,
    b = s.boxes[0];
  Object.assign(full, { x: b.x, y: b.y, charge: 100 });
  Object.assign(other, { x: b.x, y: b.y, charge: 100 });
  tick(s, new Map(), dt);
  assert.equal(s.boxes.length, initial);
  other.charge = 80;
  tick(s, new Map(), dt);
  assert.equal(s.boxes.length, initial - 1);
  assert.equal(other.charge, 100);
  assert.equal(s.fx.find((f) => f.type === "charge-box").amount, 20);
  full.charge = 0;
  tick(s, new Map(), dt);
  assert.equal(full.charge, 0);
  const retry = resetLevel(s, 0);
  assert.equal(retry.boxes.length, initial);
  Object.assign(retry.players[0], { x: b.x, y: b.y, charge: 0 });
  tick(retry, new Map(), dt);
  assert.equal(retry.players[0].charge, 60);
});

test("На машину можно запрыгнуть, а по земле можно обойти", () => {
  const s = newGame(),
    p = addPlayer(s, "ch", "ch");
  const o = LEVELS[0].terrain.find((o) => o.kind === "car"),
    keys = new Map();
  s.wave = LEVELS[0].waves.findIndex((w) => w.x > o.x);
  Object.assign(p, { x: o.x - 6, y: 230 });
  keys.set(p.id, { right: true });
  for (let i = 0; i < 8; i++) tick(s, keys, dt);
  assert.ok(p.x < o.x);
  keys.set(p.id, { right: true, jump: true });
  for (let i = 0; i < 15; i++) tick(s, keys, dt);
  keys.clear();
  for (let i = 0; i < 35; i++) tick(s, keys, dt);
  assert.ok(p.x > o.x && p.x < o.x + o.width);
  assert.equal(p.z, o.height);
  Object.assign(p, { x: o.x - 6, y: 259, z: 0 });
  keys.set(p.id, { right: true });
  for (let i = 0; i < 8; i++) tick(s, keys, dt);
  assert.ok(p.x > o.x);
  assert.equal(p.z, 0);
});

test("Разрыв настила проходится прыжком, падение возвращает на край", () => {
  const s = newGame(1),
    p = addPlayer(s, "ch", "ch");
  const o = LEVELS[1].terrain.find((o) => o.top < 222 && o.bottom > 265);
  s.wave = LEVELS[1].waves.findIndex((w) => w.x > o.x);
  Object.assign(p, { x: o.x - 5, y: 247 });
  tick(s, new Map([[p.id, { right: true }]]), dt);
  assert.equal(p.hp, 94);
  assert.ok(p.x < o.x);
  for (let i = 0; i < 14; i++) tick(s, new Map(), dt);
  for (let i = 0; i < 25; i++)
    tick(s, new Map([[p.id, { right: true, jump: true }]]), dt);
  assert.ok(p.x > o.x + o.width);
  assert.equal(p.hp, 94);
});

test("Подсветка и урон колонки используют одну фазу, импульс можно перепрыгнуть", () => {
  const s = newGame(2),
    p = addPlayer(s, "ch", "ch"),
    o = LEVELS[2].terrain.find((o) => o.kind === "soundcheck");
  const setPhase = (t) => {
    s.time = 32 + t - o.x * 0.003 - dt;
  };
  s.wave = LEVELS[2].waves.findIndex((w) => w.x > o.x);
  Object.assign(p, { x: o.x + 8, y: 242 });
  setPhase(0.5);
  tick(s, new Map(), dt);
  assert.equal(speakerPhase(o, s.time), "warning");
  assert.equal(p.hp, 100);
  setPhase(1);
  p.z = 35;
  tick(s, new Map(), dt);
  assert.equal(p.hp, 100);
  p.z = 0;
  tick(s, new Map(), dt);
  assert.equal(speakerPhase(o, s.time), "burst");
  assert.equal(p.hp, 91);
});

test("Винильщик предупреждает о броске, пластинка летит по выбранной линии", () => {
  const s = newGame(1),
    p = addPlayer(s, "ch", "ch");
  p.x = LEVELS[1].waves[0].x;
  p.y = 235;
  let primed = false;
  for (let i = 0; i < 120 && !s.discs.length; i++) {
    tick(s, new Map(), dt);
    primed ||= s.enemies[0]?.wind > 0;
  }
  assert.ok(primed);
  assert.equal(s.discs.length, 1);
  assert.equal(s.enemies[0].type, "vinyl");
  const base = structuredClone(s);
  for (const mode of ["hit", "sidestep", "jump"]) {
    const copy = structuredClone(base),
      target = copy.players[0],
      d = copy.discs[0];
    target.x = d.x + d.dir * 9;
    target.y = d.y + (mode === "sidestep" ? 21 : 0);
    target.z = mode === "jump" ? 28 : 0;
    tick(copy, new Map(), dt);
    assert.equal(target.hp, mode === "hit" ? 86 : 100);
  }
});

test("Стычки идут одиночно или парами, рыбы попадаются у воды", () => {
  LEVELS.forEach((level, index) => {
    let previous = 0;
    for (const { x, foes } of level.waves) {
      assert.ok(x - previous <= 410 && x > previous);
      assert.ok(foes.length <= 2);
      if (foes.includes("fish"))
        assert.ok(index === 1 || (index === 2 && x >= 3180 && x < 4350));
      previous = x;
    }
    assert.equal(
      level.waves.some((w) => w.foes.includes("fish")),
      index === 1 || index === 2,
    );
  });
});

test("Рыба выдаёт себя рябью, атакует и после промаха возвращается за героем", () => {
  const base = newGame(1);
  const hero = addPlayer(base, "one", "ch");
  base.nextFish = 99;
  base.wave = LEVELS[1].waves.findIndex(
    (w) => w.foes.length === 1 && w.foes[0] === "fish",
  );
  hero.x = LEVELS[1].waves[base.wave].x;
  tick(base, new Map(), dt);
  const fish = base.enemies[0];
  assert.ok(fish.fishTime < 0 && fish.y < 200 && fish.z === 0);
  for (let n = 0; n < 29; n++) tick(base, new Map(), dt);
  assert.ok(fish.z > 0 && fish.y > fish.waterY && fish.y < hero.y);
  for (const mode of ["stay", "evade", "attack"]) {
    const s = structuredClone(base),
      p = s.players[0],
      keys = new Map();
    if (mode === "evade") p.y = 265;
    if (mode === "attack") {
      p.x -= 28;
      keys.set(p.id, { hit: true });
    }
    for (let n = 0; n < 73; n++) tick(s, keys, dt);
    assert.equal(s.enemies.length, mode === "attack" ? 0 : 1);
    assert.equal(s.locked, false);
    assert.equal(s.kills, mode === "attack" ? 1 : 0);
    assert.equal(p.hp, mode === "stay" ? 92 : 100);
  }
});

test("Медпункт нужен только раненому, расходуется один раз и возвращается при повторе", () => {
  for (let level = 0; level < LEVELS.length; level++) {
    const s = newGame(level),
      p = addPlayer(s, "one", "ch"),
      station = s.health[0];
    s.wave = LEVELS[level].waves.findIndex((w) => w.x > station.x);
    assert.equal(s.health.length, 3);
    Object.assign(p, { x: station.x, y: station.y });
    tick(s, new Map(), dt);
    assert.ok(!station.used);
    p.hp = 45;
    tick(s, new Map(), dt);
    assert.equal(p.hp, 85);
    assert.ok(station.used);
    tick(s, new Map(), dt);
    assert.equal(p.hp, 85);
    assert.ok(!resetLevel(s, level).health[0].used);
  }
});

test("Засада начинается в нарисованных окнах и завершается на площадке", () => {
  const s = newGame(),
    p = addPlayer(s, "one", "l");
  s.wave = LEVELS[0].waves.findIndex((w) => w.windows);
  const wave = LEVELS[0].waves[s.wave];
  p.x = wave.x;
  tick(s, new Map(), dt);
  assert.deepEqual(
    s.enemies.map((e) => e.x),
    wave.windows,
  );
  assert.ok(s.enemies.every((e) => e.y === 194 && e.z === 65));
  for (let n = 0; n < 57; n++) tick(s, new Map(), dt);
  assert.ok(s.enemies.every((e) => !e.entrance && e.y >= 222 && e.z === 0));
});

test("Две рыбы выскакивают из разных мест по очереди", () => {
  const s = newGame(1),
    p = addPlayer(s, "one", "l");
  s.wave = LEVELS[1].waves.findIndex(
    (w) => w.foes.filter((type) => type === "fish").length === 2,
  );
  p.x = LEVELS[1].waves[s.wave].x;
  tick(s, new Map(), dt);
  const [first, second] = s.enemies;
  assert.ok(Math.abs(first.waterX - second.waterX) > 60);
  for (let i = 0; i < 27; i++) tick(s, new Map(), dt);
  assert.ok(first.z > 0 && second.fishTime < 0 && second.z === 0);
  for (let i = 0; i < 36; i++) tick(s, new Map(), dt);
  assert.ok(second.z > 0 && first.fishTime > second.fishTime);
  for (let i = 0; i < 100; i++) tick(s, new Map(), dt);
  assert.ok(!s.locked);
});

test("Винильщик быстро меняет дистанцию и переходит на линию игрока", () => {
  const s = newGame(1),
    p = addPlayer(s, "one", "ch");
  p.x = LEVELS[1].waves[0].x;
  tick(s, new Map(), dt);
  const e = s.enemies[0];
  for (const distance of [185, 55]) {
    Object.assign(e, { x: p.x + distance, y: p.y - 20, cd: 2, wind: 0 });
    for (let i = 0; i < 8; i++) tick(s, new Map(), dt);
    const moved = e.x - p.x - distance;
    assert.ok(distance > 150 ? moved < -15 : moved > 15);
    assert.ok(e.y > p.y - 10);
  }
});
