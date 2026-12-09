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
      queueInput(inputs, p.id, { ...blank(), shoot: true });
    tick(s, inputs, 0.025);
    assert.ok(a.plugged && b.plugged);
    assert.deepEqual(
      new Set(s.notes.map((n) => n.owner)),
      new Set(["one", "two"]),
    );
    for (const p of s.players)
      queueInput(inputs, p.id, { ...blank(), shoot: true });
    for (let i = 0; i < 1000 && s.phase === "playing"; i++) {
      const boss = s.enemies.find((e) => e.boss);
      for (const p of s.players) {
        const turn = Math.sign(boss.x - p.x);
        queueInput(inputs, p.id, {
          ...blank(),
          shoot: true,
          left: turn < 0 && p.facing > 0,
          right: turn > 0 && p.facing < 0,
        });
      }
      tick(s, inputs, 0.025);
    }
    assert.equal(s.phase, level === LEVELS.length - 1 ? "won" : "clear");
  });
}

test("Одно нажатие у тренировочного комбика подключает гитару и зажигает мишень", () => {
  const s = newGame(),
    p = addPlayer(s, "one", "l"),
    keys = new Map();
  const dt = 1 / 40;
  assert.ok(s.amp.targetX && !s.wave);
  queueInput(keys, p.id, { ...blank(), shoot: true });
  queueInput(keys, p.id, blank());
  tick(s, keys, dt);
  assert.ok(p.plugged);
  assert.equal(s.notes.length, 1);
  for (let i = 0; i < 20; i++) tick(s, keys, dt);
  assert.ok(s.amp.litUntil > s.time);
  p.x = s.amp.x + 204;
  tick(s, keys, dt);
  assert.equal(p.plugged, false);
});

test("Короткое нажатие перед приземлением даёт ровно один следующий прыжок", () => {
  const s = newGame(),
    p = addPlayer(s, "one", "ch"),
    keys = new Map();
  p.z = 4;
  p.vz = -110;
  queueInput(keys, p.id, { ...blank(), jump: true });
  queueInput(keys, p.id, blank());
  for (let i = 0; i < 9; i++) tick(s, keys, 0.025);
  assert.ok(p.z > 24);
  for (let i = 0; i < 60; i++) tick(s, keys, 0.025);
  assert.equal(p.z, 0);
});

test("Моль отмечает посадку, складывает крылья и снова взлетает", () => {
  const s = newGame(),
    hero = addPlayer(s, "one", "l"),
    dt = 1 / 40;
  s.wave = LEVELS[0].waves.findIndex((w) => w.foes.includes("moth"));
  hero.x = LEVELS[0].waves[s.wave].x;
  tick(s, new Map(), dt);
  const moth = s.enemies[0];
  assert.equal(moth.flight, "hover");
  const phases = new Set(),
    checked = new Set();
  for (let i = 0; i < 260; i++) {
    if (moth.flight === "dive" && !phases.has("dive")) {
      const marker = { x: moth.landing.x, y: moth.landing.y };
      hero.x += 45;
      tick(s, new Map(), dt);
      assert.deepEqual({ x: moth.landing.x, y: moth.landing.y }, marker);
    }
    phases.add(moth.flight);
    if (!checked.has(moth.flight)) {
      checked.add(moth.flight);
      for (const attack of ["hit", "chord", "shoot"]) {
        const copy = structuredClone(s),
          e = copy.enemies[0],
          p = copy.players[0];
        Object.assign(p, {
          x: e.x - 20,
          y: e.y,
          z: e.z,
          charge: 100,
          facing: 1,
          plugged: true,
        });
        copy.amp = { x: p.x, y: p.y };
        tick(copy, new Map([[p.id, { [attack]: true }]]), dt);
        if (e.flight === "ground" || moth.flight === "ground")
          assert.ok(e.hp < e.max);
        else {
          assert.equal(e.hp, e.max);
          assert.equal(p.score, 0);
        }
      }
    }
    if (moth.flight === "hover" && phases.has("rise")) break;
    tick(s, new Map(), dt);
  }
  assert.deepEqual([...phases], ["hover", "dive", "ground", "rise"]);
  assert.equal(moth.flight, "hover");
  assert.equal(hero.hp, 100);
});

test("Неудачная попытка переждать посадку моли отнимает 21 HP", () => {
  const s = newGame(),
    p = addPlayer(s, "one", "ch");
  s.wave = LEVELS[0].waves.findIndex((w) => w.foes[0] === "moth");
  p.x = LEVELS[0].waves[s.wave].x;
  for (let i = 0; i < 115; i++) tick(s, new Map(), 1 / 40);
  assert.equal(s.enemies[0].flight, "ground");
  assert.equal(p.hp, 79);
});
