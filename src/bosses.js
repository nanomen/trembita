// A committed landing or charge leaves the other lane open for a dodge.
const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
export const bossCues = [
  "Фузз зовёт кассетников",
  "Веер пластинок · перепрыгни",
  "Двойная волна · следи за второй",
  "Разгон · смени полосу",
];
function groundWave(s, e) {
  for (const dir of [-1, 1])
    s.pulses.push({ id: ++s.uid, x: e.x, y: e.y, dir, t: 1.55 });
}
function startJump(s, e, p) {
  const side = p.x < e.x ? -1 : 1;
  // The tape boss crosses behind the player on alternate volleys.
  const offset = [0, (e.crossed ? -side : side) * 68, 0, -side * 96][s.level];
  if (s.level === 1) e.crossed = !e.crossed;
  e.move = "crouch";
  e.timer = 0.48;
  e.wind = 0;
  e.landing = {
    fromX: e.x,
    fromY: e.y,
    x: clamp(e.x + clamp(p.x + offset - e.x, -180, 180), 16, s.lockX - 18),
    y: p.y,
  };
}
function land(s, e, p, { foe, spark, wound }) {
  const { x, y } = e.landing;
  Object.assign(e, {
    x,
    y,
    z: 0,
    move: "recover",
    timer: 0.68,
    face: p.x < x ? -1 : 1,
  });
  delete e.landing;
  spark(s, x, y, "dust");
  for (const q of s.players)
    if (Math.abs(q.x - x) < 24 && Math.abs(q.y - y) < 12 && q.z < 18)
      wound(s, q, 16, e.face);
  switch (s.level) {
    case 0:
      if (e.calls < 2 && (e.calls === 0 || e.hp < e.max / 2)) {
        e.calls++;
        foe(s, "tape", clamp(x - e.face * 90, 16, s.lockX - 18), y, {
          helper: true,
        });
        spark(s, x, y - 38, "rally");
      }
      break;
    case 1:
      for (const vy of [-38, 0, 38])
        s.discs.push({
          id: ++s.uid,
          x: x + e.face * 14,
          y,
          dir: e.face,
          vy,
          t: 1.55,
        });
      spark(s, x, y - 18, "vinyl");
      break;
    case 2:
      groundWave(s, e);
      e.echo = 0.96;
      break;
    case 3:
      e.move = "rev";
      e.timer = 0.55;
      e.dashEnd = clamp(p.x + e.face * 72, 16, s.lockX - 18);
      break;
  }
}
export function bossTick(s, e, p, dt, actions) {
  if (e.echo > 0) {
    e.echo -= dt;
    if (e.echo <= 0) groundWave(s, { x: e.echoX, y: e.echoY });
  }
  e.timer -= dt;
  if (e.move === "crouch") {
    if (e.timer <= 0) {
      e.move = "jump";
      e.timer = 0.76;
    }
    return;
  }
  if (e.move === "jump") {
    const t = clamp(1 - e.timer / 0.76, 0, 1),
      a = e.landing;
    e.x = a.fromX + (a.x - a.fromX) * t;
    e.y = a.fromY + (a.y - a.fromY) * t;
    e.z = 4 * t * (1 - t) * 65;
    if (t === 1) {
      land(s, e, p, actions);
      if (e.echo > 0) {
        e.echoX = e.x;
        e.echoY = e.y;
      }
    }
    return;
  }
  if (e.move === "rev") {
    if (e.timer <= 0) e.move = "dash";
    return;
  }
  if (e.move === "dash") {
    const dx = e.dashEnd - e.x;
    e.x += clamp(dx, -310 * dt, 310 * dt);
    e.step += dt * 20;
    for (const q of s.players)
      if (Math.abs(e.x - q.x) < 20 && Math.abs(e.y - q.y) < 11 && q.z < 19)
        actions.wound(s, q, 22, e.face);
    if (e.x === e.dashEnd) {
      e.move = "recover";
      e.timer = 0.8;
    }
    return;
  }
  if (e.move === "recover") {
    if (e.timer <= 0) {
      e.move = "chase";
      e.timer = e.hp < e.max / 2 ? 1.05 : 1.55;
      e.cd = 0.16;
    }
    return;
  }
  if (e.wind > 0) {
    e.wind -= dt;
    if (e.wind <= 0) {
      for (const q of s.players)
        if (Math.abs(q.x - e.x) < 43 && Math.abs(q.y - e.y) < 16 && q.z < 24)
          actions.wound(s, q, 15, e.face);
      actions.spark(s, e.x + e.face * 18, e.y - 20, "foe", e.face);
      e.cd = 0.65;
    }
    return;
  }
  if (e.timer <= 0) {
    startJump(s, e, p);
    return;
  }
  const dx = p.x - e.x,
    dy = p.y - e.y;
  e.face = dx < 0 ? -1 : 1;
  const speed = 112 + s.level * 7 + (e.hp < e.max / 2 ? 16 : 0);
  if (Math.abs(dx) > 24) e.x += e.face * speed * dt;
  e.y += clamp(dy, -86 * dt, 86 * dt);
  e.step += dt * 13;
  if (Math.abs(dx) < 39 && Math.abs(dy) < 15 && e.cd <= 0) e.wind = 0.32;
}
