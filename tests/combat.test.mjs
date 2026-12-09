import test from "node:test";
import assert from "node:assert/strict";
import {
  addPlayer,
  blank,
  LEVELS,
  newGame,
  queueInput,
  tick,
} from "../src/world.js";

for (const hero of ["ch", "l"]) {
  test("Заряженный суперудар и короткое нажатие — " + hero, () => {
    const s = newGame();
    const player = addPlayer(s, "one", hero);
    player.charge = 100;
    s.enemies.push({
      id: 1,
      type: "amp",
      hp: 90,
      max: 90,
      x: player.x + 80,
      y: player.y,
      cd: 2,
      step: 0,
      wind: 0,
      hit: 0,
    });
    const inputs = new Map();
    queueInput(inputs, player.id, { ...blank(), chord: true });
    queueInput(inputs, player.id, blank());
    tick(s, inputs, 0.025);
    assert.ok(s.enemies[0].hp <= 34);
    assert.equal(player.charge, 0);
    assert.ok(s.fx.some((effect) => effect.type === "super-" + hero));
  });
}

for (let level = 0; level < LEVELS.length; level++) {
  test("Два входа комбика, волны и победа на уровне " + (level + 1), () => {
    const s = newGame(level);
    const a = addPlayer(s, "one", "ch");
    const b = addPlayer(s, "two", "l");
    s.wave = LEVELS[level].waves.length - 1;
    a.x = LEVELS[level].waves[s.wave].x;
    b.x = a.x - 20;
    const inputs = new Map();
    tick(s, inputs, 0.025);
    assert.ok(s.amp && s.enemies.some((e) => e.boss));
    for (const p of s.players)
      queueInput(inputs, p.id, { ...blank(), plug: true, shoot: true });
    tick(s, inputs, 0.025);
    assert.ok(a.plugged && b.plugged);
    assert.deepEqual(
      new Set(s.notes.map((n) => n.owner)),
      new Set(["one", "two"]),
    );
    for (const p of s.players)
      queueInput(inputs, p.id, { ...blank(), shoot: true });
    for (let i = 0; i < 1000 && s.phase === "playing"; i++)
      tick(s, inputs, 0.025);
    assert.equal(s.phase, level === 2 ? "won" : "clear");
  });
}
