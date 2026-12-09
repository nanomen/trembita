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
    assert.equal(target.hp, mode === "hit" ? 92 : 100);
  }
});
