import React, { useEffect, useRef, useState } from "react";
import { route } from "./art.js";
import { LEVELS } from "./world.js";
import photos from "../data/photos.json";
import Icon from "./Icons.jsx";
import Panorama from "./Panorama.jsx";
const colors = ["#e5ded5", "#adc2c7", "#ad9a94"];
export function MapPanel({ initial = 0 }) {
  const [stage, setStage] = useState(initial),
    [street, setStreet] = useState(false),
    ref = useRef(null);
  const level = LEVELS[stage],
    photo = photos[stage],
    landmarks = route.landmarks || [];
  useEffect(() => {
    if (street || !ref.current) return;
    const c = ref.current.getContext("2d"),
      w = c.canvas.width,
      h = c.canvas.height;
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
    c.fillStyle = "#27272a";
    c.fillRect(0, 0, w, h);
    for (const f of route.features) {
      path(f.points);
      if (f.kind === "road") {
        c.lineWidth = 2.5;
        c.strokeStyle = "#61656e";
        c.stroke();
      } else {
        c.fillStyle = {
          building: "#49494d",
          park: "#3c4140",
          water: "#545f6b",
        }[f.kind];
        c.fill();
      }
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
  }, [stage, landmarks, street]);
  const [east, south] =
    route.stages[stage].path[Math.floor(route.stages[stage].path.length / 2)];
  const [lat0, lon0] = route.originLatLon,
    lat = lat0 - south / 111320,
    lon = lon0 + east / (111320 * Math.cos((lat0 * Math.PI) / 180));
  return (
    <>
      <div className="eyebrow">
        <Icon name="pin" size={14} /> МОСКВА · МАРЬИНО
      </div>
      <h2>Карта района</h2>
      <div className="map-mode">
        <button
          className={!street ? "selected" : ""}
          onClick={() => setStreet(false)}
        >
          План маршрута
        </button>
        <button
          className={street ? "selected" : ""}
          onClick={() => setStreet(true)}
        >
          Панорамы 360°
        </button>
      </div>
      {street ? (
        <Panorama />
      ) : (
        <>
          <div className="map-grid">
            <div>
              <canvas
                ref={ref}
                aria-label="Карта маршрута с тремя участками и ориентирами"
                width="450"
                height="400"
                className="map-canvas"
              />
              <div className="map-credit">
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noreferrer"
                >
                  © OpenStreetMap contributors · ODbL
                </a>{" "}
                ·{" "}
                <a href="./data/route.json" download>
                  Данные
                </a>
              </div>
            </div>
            <div className="map-info">
              <div className="map-stops">
                {LEVELS.map((l, i) => (
                  <button
                    key={l.asset}
                    className={stage === i ? "chosen" : ""}
                    onClick={() => setStage(i)}
                  >
                    <b style={{ color: colors[i] }}>0{i + 1}</b>
                    <span>{l.title}</span>
                  </button>
                ))}
              </div>
              <img
                className="reference"
                src={"./assets/" + level.asset + ".jpg"}
                alt={photo.caption}
              />
              <b>{photo.caption}</b>
              <small>
                Фото{" "}
                <a href={photo.url} target="_blank" rel="noreferrer">
                  {photo.author}
                </a>{" "}
                ·{" "}
                <a href={photo.licenseUrl} target="_blank" rel="noreferrer">
                  {photo.license}
                </a>
              </small>
              <a
                className="pano"
                target="_blank"
                rel="noreferrer"
                href={
                  "https://yandex.ru/maps/213/moscow/?l=stv%2Csta&ll=" +
                  lon.toFixed(6) +
                  "%2C" +
                  lat.toFixed(6) +
                  "&z=17"
                }
              >
                Панорамы в Яндекс Картах <Icon name="external" size={13} />
              </a>
            </div>
          </div>
          {!!landmarks.length && (
            <div className="landmark-list">
              {landmarks.map((l, i) => (
                <span key={l.name}>
                  <b>{i + 1}</b> {l.name}
                  {i === 0 && " · " + l.address} · {l.floors} эт.
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
