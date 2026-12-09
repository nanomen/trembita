import { LEVELS, SCHOOL, speakerPhase } from "./levels.js";
import { bossTick } from "./bosses.js";
import { walkingDogs, dogsTick } from "./dogs.js";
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
  shoot: false,
});
export function queueInput(inputs, id, keys) {
  const old = inputs.get(id) || {},
    taps = { ...old.taps };
  for (const key of ["hit", "chord", "jump", "shoot"])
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
    jumpBuffer: 0,
    plugged: false,
    waveCd: 0,
    charge: 40,
    stumble: 0,
    score: 0,
    riding: !!LEVELS[s.level].ride && (friend?.riding ?? true),
  };
  s.players.push(p);
  return p;
}
export function newGame(level = 0) {
  const scenerySeed = Math.floor(Math.random() * 0x7fffffff);
  return {
    level,
    round: 0,
    phase: "playing",
    scenerySeed,
    dogs: walkingDogs(level, LEVELS[level].length, scenerySeed),
    boats: [],
    waterShots: [],
    nextFish: 1.2,
    fishSide: 1,
    players: [],
    enemies: [],
    pulses: [],
    notes: [],
    discs: [],
    health: LEVELS[level].health.map((b) => ({ ...b })),
    boxes: LEVELS[level].boxes.map((b) => ({ ...b })),
    amp: level === 0 ? { x: 171, y: 234, targetX: 273, litUntil: 0 } : null,
    fx: [],
    wave: 0,
    locked: false,
    lockX: LEVELS[level].length - 15,
    time: 0,
    uid: 0,
    kills: 0,
  };
}
export function resetLevel(s, level) {
  const next = newGame(level);
  next.round = s.round + 1;
  next.uid = s.uid;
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
function foe(s, type, x, y, extra = {}) {
  const boss = type === "boss";
  const hp = boss
    ? 208 + s.level * 38
    : type === "fish"
      ? 15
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
    cd: type === "moth" ? 1.65 : 0.8,
    wind: 0,
    hit: 0,
    step: 0,
    boss,
    ...(boss && { move: "chase", timer: 0.85, z: 0, calls: 0 }),
    ...extra,
    ...(type === "moth" && { flight: "hover", z: 52 }),
  });
}
function spawnWave(s) {
  const level = LEVELS[s.level],
    encounter = level.waves[s.wave];
  const final = s.wave === level.waves.length - 1;
  s.locked = final;
  if (final) {
    s.amp = { x: encounter.x + 3, y: 234 };
    foe(s, "boss", level.length - 72, 246);
  } else {
    encounter.foes.forEach((type, i) => {
      if (type === "fish") {
        const second = i > 0 && encounter.foes[i - 1] === "fish";
        const x = encounter.x + (second ? -22 : 72);
        spawnFish(s, x, second ? 1.45 : 0.55);
        return;
      }
      if (encounter.boat) {
        const dir = encounter.boat,
          x = encounter.x - dir * 170;
        const boat = { id: ++s.uid, x, y: 176, dir, age: 0 };
        s.boats.push(boat);
        foe(s, type, x, boat.y - 7, { boatId: boat.id, z: 0 });
        return;
      }
      if (encounter.overFence) {
        const x = encounter.x + 90 + i * 76;
        foe(s, type, x, 185, {
          entrance: {
            fence: true,
            x,
            time: -0.38 - i * 0.32,
            landY: 236 + i * 17,
          },
          z: 0,
        });
        return;
      }
      const windowX = encounter.windows?.[i];
      if (windowX) {
        foe(s, type, windowX, 194, {
          entrance: { x: windowX, time: -0.32 - i * 0.16, landY: 240 + 14 * i },
          z: 65,
        });
        return;
      }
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
function canHit(e) {
  if (e.boatId) return false;
  if (e.type === "fish") return e.fishTime >= 0 || e.hopping;
  if (e.type === "moth") return e.flight === "ground";
  return true;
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
      !canHit(e) ||
      Math.abs(p.z - (e.z || 0)) > (superHit ? 59 : 39)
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
  return !!s.amp && Math.abs(s.amp.x - p.x) <= 72;
}
function ampTick(s, p, k, dt) {
  p.waveCd = Math.max(0, p.waveCd - dt);
  if (p.plugged && (!s.amp || Math.abs(p.x - s.amp.x) > 200 || !p.hp))
    p.plugged = false;
  if (k.shoot && !p.plugged && nearAmp(s, p)) {
    p.plugged = true;
    const targetX = s.enemies.find((e) => e.boss)?.x ?? s.amp.targetX;
    if (targetX != null && p.x !== targetX) p.facing = Math.sign(targetX - p.x);
    spark(s, p.x, p.y - 17, "plug");
  }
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
    const before = n.x;
    n.x += n.dir * 340 * dt;
    const target = s.amp?.targetX;
    if (target != null && (n.x - target) * (before - target) <= 0 && n.z < 40)
      s.amp.litUntil = s.time + 0.45;
    const p = s.players.find((q) => q.id === n.owner);
    if (!p) {
      n.t = 0;
      continue;
    }
    const e = s.enemies.find(
      (e) =>
        e.hp > 0 &&
        Math.abs(e.x - n.x) < 20 &&
        Math.abs(e.y - n.y) < (e.boss ? 35 : 24) &&
        canHit(e) &&
        Math.abs(n.z - (e.z || 0)) < 39,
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
function partyX(s, p, target) {
  const level = LEVELS[s.level];
  const others = s.players.filter((q) => q !== p && q.hp > 0);
  const left = others.length ? others[0].x - 420 : 16;
  const right = others.length ? others[0].x + 420 : level.length - 14;
  return limit(
    target,
    Math.max(16, left),
    Math.min(s.locked ? s.lockX : level.length - 14, right),
  );
}
function walkTick(s, p, k, dt) {
  const level = LEVELS[s.level],
    terrain = level.terrain;
  p.stumble = Math.max(0, p.stumble - dt);
  p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
  if (k.taps?.jump || (k.jump && !p.heldJump)) p.jumpBuffer = 0.15;
  if (p.jumpBuffer && !p.stumble && p.z <= floorAt(terrain, p.x, p.y)) {
    p.jumpBuffer = 0;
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
  p.x = partyX(s, p, target);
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
}
function rideTick(s, p, k, dt) {
  const turn = Number(!!k.down) - Number(!!k.up);
  const gear = Number(!!k.right) - Number(!!k.left);
  const wanted = gear > 0 ? 184 : gear < 0 ? 62 : 122;
  p.speed ??= 122;
  p.speed += limit(wanted - p.speed, -450 * dt, 375 * dt);
  p.facing = 1;
  p.lean = turn;
  const oldX = p.x;
  p.x = partyX(s, p, p.x + p.speed * dt);
  p.y = limit(p.y + turn * 96 * dt, FAR, NEAR);
  p.moving = Math.abs(p.x - oldX) > 0.05 || !!turn;
  p.step += (p.x - oldX) * 0.15;
  const obstacle = LEVELS[s.level].terrain.find(
    (o) =>
      Math.max(p.x, oldX) + 10 >= o.x &&
      Math.min(p.x, oldX) - 10 <= o.x + o.width &&
      p.y >= o.top - 2 &&
      p.y <= o.bottom + 2,
  );
  if (obstacle && p.lastCrash !== obstacle.x) {
    // Keep exact thirds for successive crashes, including at fractional health.
    p.hp = Math.max(0, (Math.round(p.hp * 3) - 100) / 3);
    p.inv = 0.78;
    p.speed *= 0.35;
    spark(s, p.x, p.y - 12, "crash");
  }
  p.lastCrash = obstacle?.x;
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
  if (p.riding && p.x < SCHOOL.parking) rideTick(s, p, k, dt);
  else walkTick(s, p, k, dt);
  if (p.riding && p.x >= SCHOOL.parking) {
    p.riding = false;
    p.speed = 0;
    p.lean = 0;
    spark(s, p.x, p.y, "dust");
  }
  if (!p.hp) {
    p.plugged = false;
    return;
  }
  ampTick(s, p, k, dt);
  if (!p.cd && k.chord && p.charge >= 100) strike(s, p, true);
  else if (!p.cd && k.hit) strike(s, p, false);
  if (p.hp) collectBox(s, p);
  if (p.hp > 0 && p.hp < 100 && p.z < 15) {
    const station = s.health.find(
      (b) => !b.used && Math.abs(p.x - b.x) < 25 && Math.abs(p.y - b.y) < 19,
    );
    if (station) {
      const amount = Math.min(100 - p.hp, 40);
      p.hp += amount;
      station.used = true;
      s.fx.push({
        id: ++s.uid,
        type: "heal",
        amount,
        x: p.x,
        y: p.y - 34,
        t: 0.95,
      });
    }
  }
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
  e.x = limit(e.x + e.face * move * 78 * dt, 20, s.lockX - 18);
  e.y += Math.sign(dy) * Math.min(Math.abs(dy), 55 * dt);
  e.step += dt * (move ? 8 : 2);
  if (e.cd <= 0 && distance < 205 && Math.abs(dy) < 12) e.wind = 0.68;
}
function discsTick(s, dt) {
  for (const d of s.discs) {
    d.x += d.dir * 163 * dt;
    d.y += (d.vy || 0) * dt;
    d.t -= dt;
    for (const p of s.players) {
      if (
        p.hp > 0 &&
        Math.abs(p.x - d.x) < 13 &&
        Math.abs(p.y - d.y) < 10 &&
        p.z < 23
      ) {
        wound(s, p, 14, d.dir);
        d.t = 0;
        break;
      }
    }
  }
  s.discs = s.discs.filter((d) => d.t > 0);
}
function spawnFish(s, x, delay, extra = {}) {
  foe(s, "fish", x, 174, {
    waterX: x,
    waterY: 174,
    fishTime: -delay,
    z: 0,
    ...extra,
  });
}
function shorelineTick(s, front, dt) {
  const shore = LEVELS[s.level].shore;
  if (!shore || s.locked || front < shore[0] || front > shore[1]) return;
  s.nextFish -= dt;
  if (s.nextFish > 0) return;
  // Extra jumps keep quiet stretches active, including when the player stops.
  const nearby = s.enemies.filter(
    (e) => e.type === "fish" && Math.abs(e.x - front) < 190,
  );
  if (nearby.length >= 2 || s.enemies.filter((e) => e.extraFish).length >= 3)
    return;
  const x = limit(front + s.fishSide * 100, shore[0], shore[1]);
  spawnFish(s, x, 0.52, { extraFish: true });
  s.fishSide *= -1;
  s.nextFish = 1.65;
}
function boatsTick(s, dt) {
  for (const b of s.boats) {
    b.age += dt;
    b.x += b.dir * 132 * dt;
    const rider = s.enemies.find((e) => e.boatId === b.id);
    if (!rider) continue;
    rider.x = b.x - b.dir * 8;
    rider.y = b.y - 7;
    rider.face = b.dir;
    if (b.age < 1.45) continue;
    const targets = s.players.filter((p) => p.hp > 0);
    const p = targets.reduce((a, q) =>
      Math.abs(a.x - rider.x) < Math.abs(q.x - rider.x) ? a : q,
    );
    delete rider.boatId;
    rider.entrance = {
      boat: true,
      x: rider.x,
      y: rider.y,
      time: 0,
      landX: limit(p.x, rider.x - 150, rider.x + 150),
      landY: p.y,
    };
    rider.face = p.x < rider.x ? -1 : 1;
    spark(s, rider.x, rider.y, "splash");
  }
  s.boats = s.boats.filter((b) => b.age < 6);
}
function waterShotsTick(s, dt) {
  for (const shot of s.waterShots) {
    shot.t += dt;
    const f = Math.min(1, shot.t / 0.54);
    shot.x = shot.fromX + (shot.toX - shot.fromX) * f;
    shot.y = shot.fromY + (shot.toY - shot.fromY) * f;
    shot.z = (1 - f) * shot.fromZ + f * 7 + 7 * 4 * f * (1 - f);
    const p = s.players.find(
      (p) =>
        p.hp > 0 &&
        Math.abs(p.x - shot.x) < 11 &&
        Math.abs(p.y - shot.y) < 9 &&
        shot.z >= p.z - 1 &&
        shot.z <= p.z + 28,
    );
    if (p) wound(s, p, 8, shot.toX < shot.fromX ? -1 : 1);
    if (p || f === 1) {
      shot.done = true;
      spark(s, shot.x, shot.y - shot.z, "splash");
    }
  }
  s.waterShots = s.waterShots.filter((w) => !w.done);
}
function fishTick(s, e, target, dt) {
  const previous = e.fishTime;
  e.fishTime += dt;
  if (e.fishTime < 0) return;
  if (previous < 0) {
    e.aimX = target.x;
    e.aimY = target.y;
    const lead = target.moving ? target.facing * 44 : 0;
    const standOff =
      e.extraFish && !e.hopping ? Math.sign(e.waterX - target.x) * 48 : 0;
    e.landX = limit(target.x + lead + standOff, e.waterX - 155, e.waterX + 155);
    e.landY = target.y;
    e.face = target.x < e.waterX ? -1 : 1;
    e.bit = false;
    spark(s, e.waterX, e.waterY, e.hopping ? "dust" : "splash");
  }
  const t = e.fishTime,
    shore = LEVELS[s.level].shore;
  const diving = t > 1.35 && !e.hopping;
  const travel = diving
    ? Math.max(0, 1 - (t - 1.35) / 0.6)
    : Math.min(1, t / 0.74);
  e.x = e.waterX + (e.landX - e.waterX) * travel;
  e.y = e.waterY + (e.landY - e.waterY) * travel;
  e.z =
    travel === 1
      ? 3 * Math.abs(Math.sin((t - 0.74) * 14))
      : 4 * travel * (1 - travel) * (e.hopping ? 32 : 45);
  if (previous < 0.38 && t >= 0.38 && Math.abs(e.aimX - e.x) < 195) {
    const x = e.x + e.face * 13,
      y = e.y,
      z = e.z + 6;
    s.waterShots.push({
      id: ++s.uid,
      x,
      y,
      z,
      fromX: x,
      fromY: y,
      fromZ: z,
      toX: e.aimX,
      toY: e.aimY,
      t: 0,
    });
    spark(s, x, y - z, "spit", e.face);
  }
  if (
    !e.hopping &&
    travel === 1 &&
    (target.x < shore[0] || target.x > shore[1])
  )
    e.hopping = true;
  if ((e.hopping && t >= 1) || (!e.hopping && t >= 1.95)) {
    if (!e.hopping) {
      spark(s, e.x, e.y, "splash");
      // Resurface nearer the escaping guitarist after swimming below the bank.
      e.x = limit(
        e.x + limit(target.x + e.face * 65 - e.x, -280, 280),
        shore[0],
        shore[1],
      );
    }
    e.waterX = e.x;
    e.waterY = e.y;
    e.z = 0;
    e.fishTime = e.hopping ? -0.12 : -0.55;
    return;
  }
  if (diving) e.face = e.waterX < e.landX ? -1 : 1;
  if (e.bit || diving || travel < 0.72) return;
  for (const p of s.players) {
    if (
      p.hp &&
      !p.inv &&
      Math.abs(e.x - p.x) < 20 &&
      Math.abs(e.y - p.y) < 13 &&
      Math.abs(e.z - p.z) < 17
    ) {
      wound(s, p, 8, e.face);
      e.bit = true;
      return;
    }
  }
}
const MOTH_DESCENT = 0.7,
  MOTH_REST = 1.8,
  MOTH_ASCENT = 0.45;
function mothTick(s, e, target, dt) {
  e.step += dt * 11;
  const terrain = LEVELS[s.level].terrain;
  if (e.flight === "hover") {
    const dx = target.x + Math.cos(e.step * 0.24) * 36 - e.x;
    e.x = limit(e.x + limit(dx, -92 * dt, 92 * dt), 18, s.lockX - 16);
    e.y += limit(target.y - e.y, -48 * dt, 48 * dt);
    e.z = 52 + 5 * Math.sin(e.step);
    e.face = target.x < e.x ? -1 : 1;
    if (e.cd > 0) return;
    // Commit to a clear patch of ground before displaying the landing mark.
    let x = limit(target.x, 18, s.lockX - 16);
    const obstacle = terrain.find((o) => within(o, x, target.y));
    if (obstacle) x = obstacle.x - 11;
    e.landing = { x, y: target.y, fromX: e.x, fromY: e.y, fromZ: e.z };
    e.flight = "dive";
    e.cd = MOTH_DESCENT;
    return;
  }
  if (e.flight === "dive") {
    const a = e.landing,
      t = limit(1 - e.cd / MOTH_DESCENT, 0, 1);
    e.x = a.fromX + (a.x - a.fromX) * t;
    e.y = a.fromY + (a.y - a.fromY) * t;
    e.z = a.fromZ * (1 - t * t);
    if (e.cd > 0) return;
    delete e.landing;
    e.flight = "ground";
    e.cd = MOTH_REST;
    spark(s, e.x, e.y, "dust");
    for (const p of s.players)
      if (Math.abs(p.x - e.x) < 20 && Math.abs(p.y - e.y) < 13 && p.z < 14)
        wound(s, p, 21, e.face);
    return;
  }
  if (e.flight === "ground") {
    if (e.cd <= 0) {
      e.flight = "rise";
      e.cd = MOTH_ASCENT;
    }
    return;
  }
  e.z = 52 * limit(1 - e.cd / MOTH_ASCENT, 0, 1);
  if (e.cd <= 0) {
    e.flight = "hover";
    e.cd = 1.65;
  }
}
function enemyTick(s, e, dt) {
  const candidates = s.players.filter((p) => p.hp > 0);
  if (!candidates.length || e.hp <= 0) return;
  const p = candidates.reduce((a, b) =>
    Math.hypot(a.x - e.x, a.y - e.y) < Math.hypot(b.x - e.x, b.y - e.y) ? a : b,
  );
  e.hit = Math.max(0, e.hit - dt);
  e.cd -= dt;
  if (e.boatId) return;
  if (e.boss) return bossTick(s, e, p, dt, { foe, spark, wound });
  if (e.entrance?.boat) {
    const a = e.entrance;
    a.time += dt;
    const t = Math.min(1, a.time / 0.9);
    e.x = a.x + (a.landX - a.x) * t;
    e.y = a.y + (a.landY - a.y) * t;
    e.z = 4 * t * (1 - t) * 53;
    if (t === 1) {
      delete e.entrance;
      spark(s, e.x, e.y, "dust");
      for (const q of candidates)
        if (Math.abs(q.x - e.x) < 19 && Math.abs(q.y - e.y) < 10 && q.z < 14)
          wound(s, q, 10, e.face);
      e.cd = 0.55;
    }
    return;
  }
  if (e.entrance) {
    const a = e.entrance;
    a.time += dt;
    const t = limit(a.time / 0.72, 0, 1);
    e.x = a.x - 55 * t;
    const startY = a.fence ? 185 : 194;
    e.y = startY + (a.landY - startY) * t;
    e.z = a.fence ? 192 * t * (1 - t) : 65 * (1 - t) + 92 * t * (1 - t);
    if (t === 1) {
      delete e.entrance;
      spark(s, e.x, e.y, "dust");
    }
    return;
  }
  if (
    e.type !== "fish" &&
    (!e.flight || e.flight === "hover") &&
    Math.abs(p.x - e.x) > 245
  )
    e.x += Math.sign(p.x - e.x) * (p.riding ? 135 : 82) * dt;
  if (e.type === "moth") return mothTick(s, e, p, dt);
  if (e.type === "fish") return fishTick(s, e, p, dt);
  if (e.type === "vinyl") {
    vinylTick(s, e, p, dt);
    return;
  }
  if (e.wind > 0) {
    e.wind -= dt;
    if (e.wind <= 0) {
      for (const q of candidates)
        if (Math.abs(q.x - e.x) < 34 && Math.abs(q.y - e.y) < 22 && q.z < 22)
          wound(s, q, 7, e.face);
      spark(s, e.x + 15 * e.face, e.y - 20, "foe", e.face);
      e.cd = 1.35;
    }
    return;
  }
  if (e.hit > 0.02) return;
  const dx = p.x - e.x,
    dy = p.y - e.y;
  e.face = dx < 0 ? -1 : 1;
  const speed = e.type === "amp" ? 45 : 65;
  if (Math.abs(dx) > 23) e.x += Math.sign(dx) * speed * dt;
  if (Math.abs(dy) > 4) e.y += Math.sign(dy) * Math.min(Math.abs(dy), 44 * dt);
  e.step += dt * 8;
  if (e.cd <= 0 && Math.abs(dx) < 31 && Math.abs(dy) < 19) e.wind = 0.34;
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
  shorelineTick(s, front, dt);
  boatsTick(s, dt);
  dogsTick(s, dt, wound, spark);
  notesTick(s, dt);
  for (const e of s.enemies) enemyTick(s, e, dt);
  discsTick(s, dt);
  waterShotsTick(s, dt);
  for (const w of s.pulses) {
    w.t -= dt;
    w.x += w.dir * (s.level === 2 ? 185 : 150) * dt;
    for (const p of s.players)
      if (
        Math.abs(w.x - p.x) < 10 &&
        p.z < 15 &&
        (!w.lane || Math.abs(p.y - w.y) < 11)
      )
        wound(s, p, 8, w.dir);
  }
  s.pulses = s.pulses.filter((w) => w.t > 0);
  s.fx = s.fx.filter((f) => (f.t -= dt) > 0);
  s.enemies = s.enemies.filter((e) => e.hp > 0);
  if (s.locked && !s.enemies.some((e) => e.boss)) {
    s.locked = false;
    if (s.wave === level.waves.length)
      s.phase = s.level === LEVELS.length - 1 ? "won" : "clear";
  }
}
