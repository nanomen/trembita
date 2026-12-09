import assert from "node:assert/strict";
import test from "node:test";
import { LEVELS, addPlayer, newGame, tick } from "../src/world.js";
const level = LEVELS.findIndex((l) => l.ride);
const dt = 1 / 40;

test("Три разных столкновения снимают всю шкалу, контакт с одной преградой считается раз", () => {
  const s = newGame(level),
    p = addPlayer(s, "one", "l");
  for (const [i, o] of LEVELS[level].terrain.slice(0, 3).entries()) {
    // Enter each obstacle through its front edge. Disable encounters to isolate the crashes.
    s.wave = LEVELS[level].waves.length;
    p.x = o.x - 14;
    p.y = (Math.max(o.top, 222) + Math.min(o.bottom, 265)) / 2;
    p.inv = 1;
    const inputs = new Map([[p.id, { jump: true }]]);
    for (let t = 0; t < 8; t++) tick(s, inputs, dt);
    assert.equal(p.hp, ((2 - i) * 100) / 3);
    assert.equal(p.z, 0);
  }
  assert.equal(s.phase, "lost");
});

test("Есть свободный объезд каждой преграды, газ и тормоз меняют скорость", () => {
  const s = newGame(level),
    p = addPlayer(s, "one", "ch"),
    road = LEVELS[level].terrain;
  s.wave = LEVELS[level].waves.length;
  const cruise = p.x;
  tick(s, new Map(), dt);
  assert.ok(p.x > cruise);
  const inputs = new Map([[p.id, { right: true }]]);
  for (let i = 0; i < 16; i++) tick(s, inputs, dt);
  assert.ok(p.speed > 165);
  inputs.set(p.id, { left: true });
  for (let i = 0; i < 16; i++) tick(s, inputs, dt);
  assert.ok(p.speed < 80 && p.speed > 0);
  for (const o of road.filter((o) => !o.height)) {
    p.x = o.x - 16;
    const lane = o.top <= 222 ? 265 : 222;
    p.y = lane;
    while (p.x < o.x + o.width + 18) tick(s, inputs, dt);
    assert.equal(p.hp, 100);
  }
});

test("Прыжок врага проходит над школьной оградой и не останавливает мотоцикл", () => {
  const s = newGame(level),
    p = addPlayer(s, "one", "l");
  p.x = LEVELS[level].waves[0].x;
  tick(s, new Map(), dt);
  const e = s.enemies[0];
  assert.ok(e.entrance.fence && e.y < 201 && !s.locked);
  let clearedFence = false;
  for (let i = 0; i < 56; i++) {
    tick(s, new Map(), dt);
    if (Math.abs(e.y - 201) < 2 && e.z > 32) clearedFence = true;
  }
  assert.ok(clearedFence && !e.entrance && e.y >= 222);
  assert.ok(p.x > LEVELS[level].waves[0].x + 140);
});

test("Зачистка улицы не лечит героя", () => {
  const s = newGame(),
    p = addPlayer(s, "one", "ch");
  p.x = LEVELS[0].waves[0].x;
  p.hp = 51;
  tick(s, new Map(), dt);
  assert.equal(s.locked, false);
  for (const e of s.enemies) e.hp = 0;
  tick(s, new Map(), dt);
  assert.ok(!s.locked);
  assert.equal(p.hp, 51);
});
