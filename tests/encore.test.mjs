import test from "node:test";
import assert from "node:assert/strict";
import {
  LEVELS,
  newGame,
  addPlayer,
  tick,
  resetLevel,
  changeCampaignRound,
} from "../src/world.js";
import { SCHOOL, sectionAt } from "../src/levels.js";
import {
  beatSeconds,
  concertLength,
  judgeNote,
  pianoKeys,
  score,
} from "../src/pianoScore.js";

const dt = 0.025;
function play(s, n, keys = new Map()) {
  for (let i = 0; i < n; i++) tick(s, keys, dt);
}
test("Каждую засаду можно миновать, вся погоня доходит до босса", () => {
  for (const [i, level] of LEVELS.entries()) {
    const s = newGame(i),
      p = addPlayer(s, "one", "ch");
    p.inv = 100;
    p.x = level.waves[0].x;
    play(s, 1);
    const first = s.enemies[0],
      from = first.x;
    for (const wave of level.waves.slice(1)) {
      assert.equal(s.locked, false);
      p.x = wave.x;
      play(s, 1);
    }
    assert.ok(s.locked && s.enemies.some((e) => e.boss));
    assert.ok(s.enemies.includes(first));
    play(s, 400);
    assert.ok(first.x > from + 300 && first.hp === first.max);
    s.enemies.find((e) => e.boss).hp = 0;
    play(s, 1);
    assert.equal(s.phase, i === 3 ? "won" : "clear");
    assert.ok(s.enemies.includes(first));
  }
});
test("Катер привозит видимого пассажира, тот целится перед прыжком и преследует героя", () => {
  const s = newGame(2),
    p = addPlayer(s, "one", "l");
  s.wave = LEVELS[2].waves.findIndex((w) => w.boat);
  const wave = LEVELS[2].waves[s.wave];
  p.x = wave.x;
  play(s, 1);
  const b = s.boats[0],
    e = s.enemies.find((e) => e.boatId === b.id),
    start = b.x;
  play(s, 28);
  assert.ok(Math.abs(b.x - start) > 80 && Math.abs(b.x - e.x) <= 9);
  play(s, 32);
  assert.ok(e.entrance.boat && !e.boatId);
  const to = e.entrance.landX;
  p.x = to + 100;
  play(s, 17);
  assert.equal(e.entrance.landX, to);
  assert.ok(e.z > 35);
  play(s, 20);
  assert.ok(!e.entrance && e.z === 0);
  play(s, 200);
  assert.ok(!s.boats.length && e.x > to + 10);
});
test("У берега рыбы появляются только при подходе к засаде и плюют один раз", () => {
  const s = newGame(1),
    p = addPlayer(s, "p", "ch");
  p.x = 190;
  p.inv = 30;
  play(s, 200);
  assert.equal(s.enemies.length, 0);
  s.wave = LEVELS[1].waves.findIndex((w) => w.foes.includes("fish"));
  p.x = LEVELS[1].waves[s.wave].x;
  for (let i = 0; i < 80 && !s.waterShots.length; i++) play(s, 1);
  const w = s.waterShots[0];
  assert.ok(w);
  const xy = [w.toX, w.toY];
  p.y = 222;
  play(s, 2);
  assert.deepEqual([w.toX, w.toY], xy);
  const shots = new Set([w.id]);
  for (let i = 0; i < 400; i++) {
    play(s, 1);
    for (const shot of s.waterShots) shots.add(shot.id);
    if (i > 120) assert.equal(s.enemies.length, 0);
  }
  assert.equal(shots.size, 1);
});

test("Водяной плевок можно перепрыгнуть или обойти", () => {
  const base = newGame(0),
    q = addPlayer(base, "q", "l");
  base.waterShots.push({
    id: 1,
    fromX: q.x - 45,
    fromY: q.y - 30,
    fromZ: 32,
    toX: q.x,
    toY: q.y,
    x: 0,
    y: 0,
    z: 0,
    t: 0,
  });
  for (const action of ["stay", "jump", "sidestep"]) {
    const copy = structuredClone(base);
    play(
      copy,
      23,
      new Map([
        [
          q.id,
          action === "jump"
            ? { jump: true }
            : action === "sidestep"
              ? { up: true }
              : {},
        ],
      ]),
    );
    assert.equal(copy.players[0].hp, action === "stay" ? 92 : 100);
    assert.equal(copy.waterShots.length, 0);
  }
});
test("Собака предупреждает, бросается один раз и возвращается к тому же хозяину", () => {
  const s = newGame(0),
    p = addPlayer(s, "p", "l"),
    dog = s.dogs[0];
  dog.restless = true;
  s.wave = LEVELS[0].waves.length;
  play(s, 1);
  p.x = dog.x;
  p.y = 243;
  play(s, 1);
  assert.equal(dog.mode, "bark");
  const where = dog.aimX;
  for (const dodge of [false, true]) {
    const copy = structuredClone(s),
      d = copy.dogs[0],
      q = copy.players[0];
    if (dodge) q.x = where + 70;
    const modes = new Set();
    for (let i = 0; i < 130; i++) {
      modes.add(d.mode);
      play(copy, 1);
    }
    assert.deepEqual([...modes], ["bark", "rush", "return", "walk"]);
    assert.equal(q.hp, dodge ? 100 : 93);
    assert.equal(d.chased, true);
  }
});
test("Каждый босс предупреждает о прыжке, приземляется и применяет свой приём", () => {
  for (const [i, l] of LEVELS.entries()) {
    const s = newGame(i),
      p = addPlayer(s, "p", "ch");
    s.wave = l.waves.length - 1;
    p.x = l.waves.at(-1).x;
    p.inv = 50;
    const phases = new Set(),
      waves = new Set(),
      spread = new Set();
    let helper = false,
      height = 0;
    for (let n = 0; n < 190; n++) {
      play(s, 1);
      const b = s.enemies.find((e) => e.boss);
      phases.add(b.move);
      height = Math.max(height, b.z);
      for (const w of s.pulses) waves.add(w.id);
      for (const d of s.discs) spread.add(d.vy);
      helper ||= s.enemies.some((e) => e.helper);
    }
    assert.ok(
      height > 60 && ["crouch", "jump", "recover"].every((k) => phases.has(k)),
    );
    if (i === 0) assert.ok(helper);
    if (i === 1)
      assert.deepEqual(
        [...spread].sort((a, b) => a - b),
        [-38, 0, 38],
      );
    if (i === 2) assert.equal(waves.size, 4);
    if (i === 3) assert.ok(phases.has("rev") && phases.has("dash"));
  }
});
test("У входа каждый музыкант оставляет мотоцикл, пешком проходит коридор и попадает в зал", () => {
  const s = newGame(3),
    p = addPlayer(s, "p", "ch");
  p.x = SCHOOL.parking - 1;
  play(s, 1);
  assert.ok(!p.riding);
  const x = p.x;
  play(s, 4);
  assert.equal(p.x, x);
  assert.equal(addPlayer(s, "q", "l").riding, false);
  p.x = SCHOOL.door + 20;
  play(s, 1, new Map([[p.id, { jump: true }]]));
  assert.ok(p.z > 0);
  assert.equal(sectionAt(LEVELS[3], p.x).scene, "schoolCorridor");
  assert.equal(
    sectionAt(LEVELS[3], LEVELS[3].waves.at(-1).x).scene,
    "schoolHall",
  );
  assert.equal(resetLevel(s, 3).players[0].riding, true);
});
test("Концерт укладывается в полминуты, все ноты достижимы и засчитываются по одному разу", () => {
  assert.ok(concertLength < 30);
  assert.ok(score.filter((n) => n.beat < 32).length && score.at(-1).beat < 64);
  const hits = new Set();
  for (const [i, n] of score.entries()) {
    assert.ok(pianoKeys.some((k) => k.midi === n.midi));
    assert.equal(judgeNote(n.midi, n.time, hits), i);
    hits.add(i);
    assert.equal(judgeNote(n.midi, n.time, hits), -1);
  }
  assert.equal(judgeNote(64, beatSeconds, new Set()), -1);
});

test("Кампания переходит дальше только после босса и полностью сбрасывается при новом прохождении", () => {
  const s = newGame();
  const p = addPlayer(s, "one", "l");
  addPlayer(s, "two", "ch");
  assert.equal(s.level, 0);
  p.score = 1200;
  p.charge = 100;
  p.hp = 8;
  let current = s;
  for (let level = 0; level < LEVELS.length; level++) {
    assert.equal(current.level, level);
    for (const action of ["next", "restart", "retry"])
      assert.equal(changeCampaignRound(current, action), current);
    current.phase = "lost";
    assert.equal(changeCampaignRound(current, "next"), current);
    assert.equal(changeCampaignRound(current, "retry").level, level);
    if (level === LEVELS.length - 1) break;
    current.phase = "clear";
    current = changeCampaignRound(current, "next");
    assert.equal(current.players[0].score, 1200);
  }
  current.phase = "won";
  current.kills = 9;
  current.boxes.length = 0;
  const fresh = changeCampaignRound(current, "restart");
  assert.equal(fresh.level, 0);
  assert.equal(fresh.phase, "playing");
  assert.equal(fresh.round, current.round + 1);
  assert.equal(fresh.time, 0);
  assert.equal(fresh.kills, 0);
  assert.equal(fresh.wave, 0);
  assert.deepEqual(fresh.boxes, LEVELS[0].boxes);
  assert.deepEqual(
    fresh.players.map((p) => [p.id, p.hero, p.hp, p.score, p.charge]),
    [
      ["one", "l", 100, 0, 40],
      ["two", "ch", 100, 0, 40],
    ],
  );
  assert.equal(changeCampaignRound(fresh, "restart"), fresh);
});
