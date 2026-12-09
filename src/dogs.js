// The same walker path drives the leash, the sprite and the dog's return.
export function walkerPosition(level, n, time) {
  const center = 119 + n * 235;
  const range = 70 + ((n * 13) % 37);
  const speed = 10 + ((n * 7 + level) % 8);
  const progress = (time * speed + n * 73 + level * 35) % (range * 4);
  const dir = progress < range * 2 ? 1 : -1;
  return {
    x: center + (dir === 1 ? progress : range * 4 - progress) - range,
    y: 210 + (n % 3) * 2,
    dir,
    stride: Math.sin(time * speed * 0.36 + n),
  };
}
export function walkingDogs(level, length, seed) {
  const dogs = [];
  for (let n = 2; 119 + n * 235 < length - 500; n += 3) {
    if (
      (level === 0 && 119 + n * 235 > 3200) ||
      (level === 3 && 119 + n * 235 > 1320)
    )
      break;
    dogs.push({
      walker: n,
      mode: "walk",
      pause: 0,
      restless: (dogs.length + (seed % 3)) % 3 === 0 && level !== 3,
    });
  }
  return dogs;
}
export function dogOwner(level, dog, time) {
  return walkerPosition(level, dog.walker, (dog.waitSince ?? time) - dog.pause);
}
export function dogsTick(s, dt, wound, spark) {
  for (const dog of s.dogs) {
    const owner = dogOwner(s.level, dog, s.time);
    const heelX = owner.x + owner.dir * 20;
    if (dog.mode === "walk") {
      Object.assign(dog, { x: heelX, y: owner.y + 2, dir: owner.dir });
      if (!dog.restless || dog.chased || s.enemies.some((e) => e.boss))
        continue;
      const target = s.players.find(
        (p) => p.hp > 0 && Math.abs(p.x - dog.x) < 86,
      );
      if (!target) continue;
      Object.assign(dog, {
        mode: "bark",
        chased: true,
        waitSince: s.time,
        timer: 0.48,
        aimX: target.x,
        aimY: target.y,
        dir: target.x < dog.x ? -1 : 1,
      });
      spark(s, dog.x, dog.y - 17, "bark", dog.dir);
      continue;
    }
    if (dog.mode === "bark") {
      dog.timer -= dt;
      if (dog.timer <= 0) dog.mode = "rush";
      continue;
    }
    const rushing = dog.mode === "rush";
    const dx = (rushing ? dog.aimX : heelX) - dog.x;
    const dy = (rushing ? dog.aimY : owner.y + 2) - dog.y;
    const distance = Math.hypot(dx, dy),
      step = (rushing ? 170 : 105) * dt;
    const fraction = Math.min(1, step / (distance || 1));
    dog.x += dx * fraction;
    dog.y += dy * fraction;
    if (Math.abs(dx) > 1) dog.dir = Math.sign(dx);
    if (rushing) {
      const victim = s.players.find(
        (p) =>
          p.hp > 0 &&
          Math.abs(p.x - dog.x) < 13 &&
          Math.abs(p.y - dog.y) < 8 &&
          p.z < 14,
      );
      if (victim) wound(s, victim, 7, dog.dir);
      if (victim || fraction === 1) dog.mode = "return";
    } else if (fraction === 1) {
      dog.mode = "walk";
      dog.pause += s.time - dog.waitSince;
      delete dog.waitSince;
    }
  }
}
