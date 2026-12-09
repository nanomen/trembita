import { LEVELS, speakerPhase } from "./levels.js";
export { LEVELS };
export const HEROES = {
  ch: {
    name: "Леха Ч",
    instrument: "Акустическая «Трембита»",
    color: "#d7c7b5",
  },
  l: { name: "Леха Л", instrument: "Красная Gibson SG", color: "#adc2c7" },
};
export const W = 640,
  H = 282,
  NEAR = 265,
  FAR = 222;
export const limit = (v, a, b) => Math.max(a, Math.min(b, v));
export const blank = () => ({
  left: false,
  right: false,
  up: false,
  down: false,
  hit: false,
  chord: false,
  jump: false,
  plug: false,
  shoot: false,
});
export function queueInput(inputs, id, keys) {
  const old = inputs.get(id) || {},
    taps = { ...old.taps };
  for (const key of ["hit", "chord", "jump", "plug", "shoot"])
    if (keys[key] && !old[key]) taps[key] = true;
  inputs.set(id, { ...keys, taps });
}
export function addPlayer(s, id, hero) {
  const friend = s.players.find((p) => p.hp > 0) || s.players[0];
  const p = {
    id,
    hero,
    x: friend ? limit(friend.x - 32, 16, LEVELS[s.level].length - 16) : 100,
    y: friend ? limit(friend.y + 8, FAR, NEAR) : 246,
    z: 0,
    vz: 0,
    facing: 1,
    hp: 100,
    inv: 0,
    attack: 0,
    cd: 0,
    special: 0,
    step: 0,
    moving: false,
    heldJump: false,
    heldPlug: false,
    plugged: false,
    waveCd: 0,
    charge: 40,
    stumble: 0,
    score: 0,
  };
  s.players.push(p);
  return p;
}
export function newGame(level = 0) {
  return {
    level,
    phase: "playing",
    players: [],
    enemies: [],
    pulses: [],
    notes: [],
    discs: [],
    boxes: LEVELS[level].boxes.map((b) => ({ ...b })),
    amp: null,
    fx: [],
    wave: 0,
    locked: false,
    lockX: 0,
    time: 0,
    uid: 0,
    kills: 0,
  };
}
export function resetLevel(s, level) {
  const next = newGame(level);
  for (const old of s.players) {
    const p = addPlayer(next, old.id, old.hero);
    p.score = old.score;
    p.charge = Math.max(40, old.charge);
  }
  return next;
}
function spark(s, x, y, type, dir = 1) {
  s.fx.push({ id: ++s.uid, x, y, type, dir, t: 0.28 });
}
function foe(s, type, x, y) {
  const boss = type === "boss";
  const hp = boss
    ? 170 + s.level * 38
    : type === "amp"
      ? 42
      : type === "vinyl"
        ? 38
        : 30;
  s.enemies.push({
    id: ++s.uid,
    type,
    x,
    y,
    hp,
    max: hp,
    face: -1,
    cd: 0.8,
    wind: 0,
    hit: 0,
    step: 0,
    boss,
  });
}
function spawnWave(s) {
  const level = LEVELS[s.level],
    encounter = level.waves[s.wave];
  const final = s.wave === level.waves.length - 1;
  s.locked = true;
  s.lockX = final ? level.length - 15 : encounter.x + 264;
  if (final) {
    s.amp = { x: encounter.x + 3, y: 234 };
    foe(s, "boss", level.length - 72, 246);
  } else {
    encounter.foes.forEach((type, i) => {
      const fromBehind = type === "flank";
      const x = fromBehind ? encounter.x - 115 : encounter.x + 142 + i * 40;
      foe(s, fromBehind ? "tape" : type, x, [235, 257, 245][i]);
    });
  }
  s.wave++;
}
function damage(s, p, e, amount, force, gain) {
  if (e.hp <= 0) return;
  e.hp = Math.max(0, e.hp - amount);
  e.hit = 0.16;
  e.x = limit(
    e.x + (e.x < p.x ? -1 : 1) * (e.boss ? force * 0.4 : force),
    15,
    LEVELS[s.level].length - 18,
  );
  spark(s, e.x, e.y - 24, "impact");
  p.score += amount;
  p.charge = Math.min(100, p.charge + gain);
  if (!e.hp) {
    s.kills++;
    p.score += 60;
    spark(s, e.x, e.y - 24, "break");
  }
}
function strike(s, p, superHit) {
  const acoustic = p.hero === "ch";
  p.attack = superHit ? 0.44 : 0.25;
  p.cd = superHit ? 0.5 : 0.3;
  if (superHit) {
    p.charge = 0;
    p.special = 0.44;
    p.inv = Math.max(p.inv, 0.45);
    spark(s, p.x, p.y - p.z - 21, acoustic ? "super-ch" : "super-l", p.facing);
  } else
    spark(
      s,
      p.x + p.facing * 20,
      p.y - p.z - 22,
      acoustic ? "acoustic" : "electric",
      p.facing,
    );
  for (const e of s.enemies) {
    const dx = e.x - p.x,
      side = dx * p.facing;
    const inReach = superHit
      ? acoustic
        ? Math.abs(dx) < 132
        : side >= -16 && side <= 185
      : side >= -14 && side < 51;
    if (
      !inReach ||
      Math.abs(p.y - e.y) > (superHit ? 55 : 19) ||
      p.z > (superHit ? 59 : 39)
    )
      continue;
    damage(
      s,
      p,
      e,
      superHit ? (acoustic ? 56 : 65) : 15,
      superHit ? 28 : 6,
      superHit ? 0 : 18,
    );
  }
}
export function nearAmp(s, p) {
  return (
    !!s.amp && Math.abs(s.amp.x - p.x) < 65 && Math.abs(s.amp.y - p.y) < 34
  );
}
function ampTick(s, p, k, dt) {
  p.waveCd = Math.max(0, p.waveCd - dt);
  if (p.plugged && (!s.amp || Math.abs(p.x - s.amp.x) > 200 || !p.hp))
    p.plugged = false;
  if (k.plug && !p.heldPlug) {
    if (p.plugged) p.plugged = false;
    else if (nearAmp(s, p)) {
      p.plugged = true;
      spark(s, p.x, p.y - 17, "plug");
    }
  }
  p.heldPlug = !!k.plug;
  if (!p.plugged || !k.shoot || p.waveCd > 0) return;
  p.waveCd = 0.46;
  p.attack = 0.16;
  s.notes.push({
    id: ++s.uid,
    owner: p.id,
    hero: p.hero,
    x: p.x + p.facing * 16,
    y: p.y,
    z: p.z + 21,
    dir: p.facing,
    t: 1.25,
  });
  spark(s, p.x + 14 * p.facing, p.y - 21, "wave", p.facing);
}
function notesTick(s, dt) {
  for (const n of s.notes) {
    n.t -= dt;
    n.x += n.dir * 340 * dt;
    const p = s.players.find((q) => q.id === n.owner);
    if (!p) {
      n.t = 0;
      continue;
    }
    const e = s.enemies.find(
      (e) =>
        e.hp > 0 &&
        Math.abs(e.x - n.x) < 20 &&
        Math.abs(e.y - n.y) < 24 &&
        n.z < (e.boss ? 64 : 39),
    );
    if (e) {
      damage(s, p, e, 23, 8, 7);
      n.t = 0;
    }
  }
  s.notes = s.notes.filter((n) => n.t > 0);
}
function wound(s, p, value, dir) {
  if (!p || p.inv > 0 || p.hp <= 0) return;
  p.hp = Math.max(0, p.hp - value);
  p.inv = 0.78;
  p.x = limit(p.x + dir * 8, 18, LEVELS[s.level].length - 12);
  spark(s, p.x, p.y - p.z - 24, "hurt");
}
function within(o, x, y) {
  return (
    x >= o.x - 3 &&
    x <= o.x + o.width + 3 &&
    y >= o.top - 2 &&
    y <= o.bottom + 2
  );
}
function floorAt(terrain, x, y) {
  return terrain.reduce(
    (height, o) =>
      o.height && within(o, x, y) ? Math.max(o.height, height) : height,
    0,
  );
}
function collectBox(s, p) {
  if (p.charge >= 100 || p.z > 18) return;
  const index = s.boxes.findIndex(
    (b) => Math.abs(b.x - p.x) < 19 && Math.abs(b.y - p.y) < 12,
  );
  if (index < 0) return;
  const [b] = s.boxes.splice(index, 1),
    amount = Math.min(60, 100 - p.charge);
  p.charge += amount;
  s.fx.push({
    id: ++s.uid,
    type: "charge-box",
    amount,
    x: b.x,
    y: b.y - 18,
    t: 0.95,
  });
}
function playerTick(s, p, k, dt) {
  p.cd = Math.max(0, p.cd - dt);
  p.inv = Math.max(0, p.inv - dt);
  p.attack = Math.max(0, p.attack - dt);
  p.special = Math.max(0, p.special - dt);
  if (!p.hp) {
    p.moving = false;
    p.plugged = false;
    return;
  }
  const level = LEVELS[s.level],
    terrain = level.terrain;
  p.stumble = Math.max(0, p.stumble - dt);
  if (
    k.jump &&
    !p.heldJump &&
    !p.stumble &&
    p.z <= floorAt(terrain, p.x, p.y)
  ) {
    p.vz = 235;
    spark(s, p.x, p.y, "dust");
  }
  p.heldJump = !!k.jump;
  p.vz -= 575 * dt;
  p.z = Math.max(0, p.z + p.vz * dt);
  const dx = p.stumble ? 0 : Number(!!k.right) - Number(!!k.left);
  const dy = p.stumble ? 0 : Number(!!k.down) - Number(!!k.up);
  if (dx) p.facing = dx;
  // Land on solid props from above. Resolve horizontal and depth movement
  // separately so a musician can slide around a parked car or walk off its roof.
  const floor = floorAt(terrain, p.x, p.y);
  if (p.z <= floor) {
    p.z = floor;
    p.vz = 0;
  }
  let target = p.x + dx * 125 * dt;
  if (floorAt(terrain, target, p.y) > p.z) target = p.x;
  const others = s.players.filter((q) => q !== p && q.hp > 0);
  const left = others.length ? others[0].x - 420 : 16;
  const right = others.length ? others[0].x + 420 : level.length - 14;
  p.x = limit(
    target,
    Math.max(16, left),
    Math.min(s.locked ? s.lockX : level.length - 14, right),
  );
  const nextY = limit(p.y + dy * 78 * dt, FAR, NEAR);
  if (floorAt(terrain, p.x, nextY) <= p.z) p.y = nextY;
  for (const o of terrain) {
    if (o.height || !within(o, p.x, p.y)) continue;
    if (o.kind === "gap" && p.z < 5) {
      const dir = p.x < o.x + o.width / 2 ? -1 : 1;
      spark(s, p.x, p.y, "splash");
      wound(s, p, 6, dir);
      p.x = dir < 0 ? o.x - 13 : o.x + o.width + 13;
      p.stumble = 0.28;
      p.z = 0;
      p.vz = 0;
    }
    if (
      o.kind === "soundcheck" &&
      speakerPhase(o, s.time) === "burst" &&
      p.z < 24
    )
      wound(s, p, 9, p.x < o.x + o.width / 2 ? -1 : 1);
  }
  p.moving = dx !== 0 || dy !== 0;
  if (p.moving) p.step += dt * 10;
  ampTick(s, p, k, dt);
  if (!p.cd && k.chord && p.charge >= 100) strike(s, p, true);
  else if (!p.cd && k.hit) strike(s, p, false);
  if (p.hp) collectBox(s, p);
}
function vinylTick(s, e, p, dt) {
  if (e.wind > 0) {
    e.wind -= dt;
    if (e.wind <= 0) {
      s.discs.push({
        id: ++s.uid,
        x: e.x + e.face * 15,
        y: e.y,
        dir: e.face,
        t: 1.35,
      });
      spark(s, e.x + e.face * 16, e.y - 18, "vinyl");
      e.cd = 1.55;
    }
    return;
  }
  if (e.hit > 0.02) return;
  const dx = p.x - e.x,
    dy = p.y - e.y;
  e.face = dx < 0 ? -1 : 1;
  const distance = Math.abs(dx);
  const move = distance > 156 ? 1 : distance < 84 ? -1 : 0;
  e.x = limit(e.x + e.face * move * 47 * dt, 20, s.lockX - 18);
  e.y += Math.sign(dy) * Math.min(Math.abs(dy), 32 * dt);
  e.step += dt * (move ? 8 : 2);
  if (e.cd <= 0 && distance < 205 && Math.abs(dy) < 12) e.wind = 0.68;
}
function discsTick(s, dt) {
  for (const d of s.discs) {
    d.x += d.dir * 163 * dt;
    d.t -= dt;
    for (const p of s.players) {
      if (
        p.hp > 0 &&
        Math.abs(p.x - d.x) < 13 &&
        Math.abs(p.y - d.y) < 10 &&
        p.z < 23
      ) {
        wound(s, p, 8, d.dir);
        d.t = 0;
        break;
      }
    }
  }
  s.discs = s.discs.filter((d) => d.t > 0);
}
function enemyTick(s, e, dt) {
  const candidates = s.players.filter((p) => p.hp > 0);
  if (!candidates.length || e.hp <= 0) return;
  const p = candidates.reduce((a, b) =>
    Math.hypot(a.x - e.x, a.y - e.y) < Math.hypot(b.x - e.x, b.y - e.y) ? a : b,
  );
  e.hit = Math.max(0, e.hit - dt);
  e.cd -= dt;
  if (e.type === "vinyl") {
    vinylTick(s, e, p, dt);
    return;
  }
  if (e.wind > 0) {
    e.wind -= dt;
    if (e.wind <= 0) {
      if (e.boss && s.level !== 0) {
        for (const dir of [-1, 1])
          s.pulses.push({
            id: ++s.uid,
            x: e.x,
            y: e.y,
            dir,
            t: s.level === 2 ? 1.6 : 1.15,
          });
      }
      for (const q of candidates)
        if (
          Math.abs(q.x - e.x) < (e.boss ? 57 : 34) &&
          Math.abs(q.y - e.y) < 22 &&
          q.z < 22
        )
          wound(s, q, e.boss ? 14 : 7, e.face);
      spark(s, e.x + 15 * e.face, e.y - 20, "foe", e.face);
      e.cd = e.boss ? 1.05 : 1.35;
    }
    return;
  }
  if (e.hit > 0.02) return;
  const dx = p.x - e.x,
    dy = p.y - e.y;
  e.face = dx < 0 ? -1 : 1;
  const speed = e.boss ? 58 + s.level * 4 : e.type === "amp" ? 45 : 65;
  if (Math.abs(dx) > 23) e.x += Math.sign(dx) * speed * dt;
  if (Math.abs(dy) > 4) e.y += Math.sign(dy) * Math.min(Math.abs(dy), 44 * dt);
  e.step += dt * 8;
  if (
    e.cd <= 0 &&
    Math.abs(dx) < (e.boss && s.level > 0 ? 105 : 31) &&
    Math.abs(dy) < 19
  )
    e.wind = e.boss ? 0.53 : 0.34;
}
export function tick(s, inputs, dt) {
  if (s.phase !== "playing") return;
  s.time += dt;
  for (const p of s.players) {
    const k = inputs.get(p.id) || {};
    playerTick(s, p, k.taps ? { ...k, ...k.taps } : k, dt);
    if (k.taps) delete k.taps;
  }
  if (!s.players.some((p) => p.hp > 0)) {
    s.phase = "lost";
    return;
  }
  const front = Math.max(...s.players.filter((p) => p.hp > 0).map((p) => p.x));
  const level = LEVELS[s.level];
  if (
    !s.locked &&
    s.wave < level.waves.length &&
    front >= level.waves[s.wave].x
  )
    spawnWave(s);
  notesTick(s, dt);
  for (const e of s.enemies) enemyTick(s, e, dt);
  discsTick(s, dt);
  for (const w of s.pulses) {
    w.t -= dt;
    w.x += w.dir * (s.level === 2 ? 185 : 150) * dt;
    for (const p of s.players)
      if (Math.abs(w.x - p.x) < 10 && p.z < 15) wound(s, p, 8, w.dir);
  }
  s.pulses = s.pulses.filter((w) => w.t > 0);
  s.fx = s.fx.filter((f) => (f.t -= dt) > 0);
  s.enemies = s.enemies.filter((e) => e.hp > 0);
  if (s.locked && !s.enemies.length) {
    s.locked = false;
    if (s.wave === level.waves.length)
      s.phase = s.level === 2 ? "won" : "clear";
    else for (const p of s.players) if (p.hp) p.hp = Math.min(100, p.hp + 15);
  }
}
