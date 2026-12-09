import route from "../data/route.json" with { type: "json" };
import { LEVELS, SCHOOL } from "./levels.js";
export { route };
const limit = (v, a, b) => Math.max(a, Math.min(b, v));
export const worldAt = (level, fraction) =>
  100 + fraction * (LEVELS[level].length - 114);
export const progressAt = (level, x) =>
  limit((x - 100) / (LEVELS[level].length - 114), 0, 1);
const distances = route.stages.map(({ path }) => {
  let sum = 0;
  return path.map(([x, y], i) =>
    i ? (sum += Math.hypot(x - path[i - 1][0], y - path[i - 1][1])) : 0,
  );
});
export function routePoint(level, x) {
  const line = route.stages[level].path,
    marks = distances[level];
  const progress = LEVELS[level].ride
    ? limit((x - 100) / (SCHOOL.door - 100), 0, 1)
    : progressAt(level, x);
  const d = progress * marks.at(-1);
  const i = marks.findIndex((n) => n >= d);
  if (i <= 0) return line[0];
  const t = (d - marks[i - 1]) / (marks[i] - marks[i - 1]);
  return line[i].map((v, k) => line[i - 1][k] + (v - line[i - 1][k]) * t);
}
export function nearestStation(center, points) {
  let nearest = Infinity,
    station = 0,
    walk = 0,
    angle = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i],
      dx = bx - ax,
      dy = by - ay,
      len = Math.hypot(dx, dy);
    if (!len) continue;
    const k = limit(
      ((center[0] - ax) * dx + (center[1] - ay) * dy) / (len * len),
      0,
      1,
    );
    const dist = Math.hypot(ax + dx * k - center[0], ay + dy * k - center[1]);
    if (dist < nearest) {
      nearest = dist;
      station = walk + len * k;
      angle = Math.atan2(dy, dx);
    }
    walk += len;
  }
  return { station, dist: nearest, angle };
}

export const places = route.places.map((p) => {
  const station = nearestStation(p.point, route.stages[p.level].path).station;
  return { ...p, x: worldAt(p.level, station / distances[p.level].at(-1)) };
});

// Cut across the mapped water polygon at this station. The ponds lie west
// of the path, the river south of the park. Distances are local metres.
const shores = [
  null,
  route.features.find((f) => f.id.startsWith("r62988-")).points,
  route.features.find((f) => f.id.startsWith("r1944913-")).points,
];
export function waterDistances(level, x) {
  const at = routePoint(level, x),
    along = level === 1 ? 1 : 0,
    across = 1 - along,
    sign = level === 1 ? -1 : 1;
  const edges = shores[level],
    hits = [];
  for (let i = 1; i < edges.length; i++) {
    const a = edges[i - 1],
      b = edges[i];
    if (a[along] > at[along] === b[along] > at[along]) continue;
    const t = (at[along] - a[along]) / (b[along] - a[along]);
    const distance =
      sign * (a[across] + t * (b[across] - a[across]) - at[across]);
    if (distance >= 0) hits.push(distance);
  }
  hits.sort((a, b) => a - b);
  return hits.length >= 2 ? { near: hits[0], width: hits[1] - hits[0] } : null;
}
