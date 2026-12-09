import assert from "node:assert/strict";
import test from "node:test";
import {
  route,
  places,
  routePoint,
  worldAt,
  nearestStation,
  waterDistances,
} from "../src/geography.js";
import { LEVELS, sectionAt } from "../src/levels.js";
test("Метки маршрута совпадают с положением игровых объектов", () => {
  for (const [level, stage] of route.stages.entries()) {
    assert.deepEqual(routePoint(level, 100), stage.path[0]);
    const end = routePoint(level, LEVELS[level].length);
    assert.ok(
      Math.hypot(end[0] - stage.path.at(-1)[0], end[1] - stage.path.at(-1)[1]) <
        1e-6,
    );
  }
  for (const p of places) {
    const projected = routePoint(p.level, p.x),
      nearest = nearestStation(p.point, route.stages[p.level].path);
    assert.ok(
      Math.abs(
        Math.hypot(projected[0] - p.point[0], projected[1] - p.point[1]) -
          nearest.dist,
      ) < 0.01,
    );
    assert.equal(
      sectionAt(LEVELS[p.level], p.x).scene,
      p.key === "football" ? "football" : "avenue",
    );
  }
  for (const b of route.landmarks) assert.ok(worldAt(0, b.position) < 3340);
  assert.ok(waterDistances(1, 2100).width > 5);
  assert.ok(waterDistances(2, 3900).near < waterDistances(2, 100).near);
});
