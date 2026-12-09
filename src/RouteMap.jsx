import React, { useEffect, useRef } from "react";
import { route, places, routePoint } from "./geography.js";
export const mapLabels = [...route.landmarks, ...places];
export const colors = ["#e5ded5", "#adc2c7", "#d4afa3", "#edc987"];
const bases = [];
function mapBase(stage) {
  const landmarks = mapLabels;
  const canvas = document.createElement("canvas"),
    w = 450,
    h = 400;
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  const all = route.stages
      .flatMap((s) => s.path)
      .concat(landmarks.map((l) => l.point)),
    xs = all.map((p) => p[0]),
    ys = all.map((p) => p[1]);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const scale = Math.min(
    (w - 80) / (maxX - minX || 1),
    (h - 55) / (maxY - minY || 1),
  );
  const px = ([x, y]) => [
    (x - (minX + maxX) / 2) * scale + w / 2,
    (y - (minY + maxY) / 2) * scale + h / 2,
  ];
  const path = (points) => {
    c.beginPath();
    points.forEach((p, i) => {
      const [x, y] = px(p);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
  };
  c.fillStyle = "#111e30";
  c.fillRect(0, 0, w, h);
  for (const f of route.features) {
    path(f.points);
    if (f.kind === "road") {
      c.lineWidth = 2.5;
      c.strokeStyle = "#61656e";
      c.stroke();
    } else {
      c.fillStyle = {
        building: "#435264",
        park: "#3c4140",
        water: "#375e77",
      }[f.kind];
      c.fill();
    }
  }
  for (const place of places) {
    path(place.points);
    c.fillStyle = place.key === "football" ? "#779879" : "#86adba";
    c.fill();
  }
  route.stages.forEach((s, i) => {
    path(s.path);
    c.strokeStyle = colors[i];
    c.globalAlpha = i === stage ? 1 : 0.38;
    c.lineWidth = i === stage ? 4 : 3;
    c.stroke();
    c.globalAlpha = 1;
  });
  const selected = route.stages[stage];
  for (const [i, p] of [selected.path[0], selected.path.at(-1)].entries()) {
    const [x, y] = px(p);
    c.fillStyle = colors[stage];
    c.beginPath();
    c.arc(x, y, 6, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#151a20";
    c.fillRect(x - 2, y - 2, 4, 4);
  }
  landmarks.forEach((l, i) => {
    const [x, y] = px(l.point);
    c.fillStyle = "#15191d";
    c.fillRect(x - 8, y - 8, 16, 16);
    c.strokeStyle = "#e5ded5";
    c.strokeRect(x - 8, y - 8, 16, 16);
    c.fillStyle = "#f3f1ec";
    c.font = "bold 11px monospace";
    c.textAlign = "center";
    c.fillText(String(i + 1), x, y + 4);
  });
  c.textAlign = "left";
  c.fillStyle = "#9aa8ab";
  c.font = "12px monospace";
  c.fillText("↑ С", 12, 19);
  c.fillRect(12, h - 14, 100 * scale, 2);
  c.fillText("100 м", 12, h - 21);
  return { canvas, project: px };
}
export function RouteMap({ stage, players = [], compact = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const base = (bases[stage] ??= mapBase(stage));
    const c = ref.current.getContext("2d");
    c.drawImage(base.canvas, 0, 0);
    for (const p of players) {
      const [x, y] = base.project(routePoint(stage, p.x));
      c.beginPath();
      c.arc(x, y, compact ? 12 : 7, 0, Math.PI * 2);
      c.fillStyle = p.hero === "ch" ? "#ffd883" : "#ff9e91";
      c.fill();
      c.strokeStyle = "#15212c";
      c.lineWidth = compact ? 4 : 2;
      c.stroke();
    }
  }, [stage, players, compact]);
  return (
    <canvas
      ref={ref}
      width="450"
      height="400"
      className={compact ? "mini-canvas" : "map-canvas"}
      aria-label={
        compact
          ? "Положение на маршруте"
          : "Карта маршрута с четырьмя участками и ориентирами"
      }
    />
  );
}
