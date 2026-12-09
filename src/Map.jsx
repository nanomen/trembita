import React, { useState } from "react";
import { route } from "./geography.js";
import { RouteMap, mapLabels, colors } from "./RouteMap.jsx";
import { LEVELS } from "./world.js";
import photos from "../data/photos.json";
import Icon from "./Icons.jsx";
import Panorama from "./Panorama.jsx";

export function MapPanel({ initial = 0, state }) {
  const [stage, setStage] = useState(initial),
    [street, setStreet] = useState(false);
  const level = LEVELS[stage],
    photo = photos[stage],
    landmarks = mapLabels;
  const [east, south] =
    route.stages[stage].path[Math.floor(route.stages[stage].path.length / 2)];
  const [lat0, lon0] = route.originLatLon,
    lat = lat0 - south / 111320,
    lon = lon0 + east / (111320 * Math.cos((lat0 * Math.PI) / 180));
  return (
    <>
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
              <RouteMap
                stage={stage}
                players={stage === state?.level ? state.players : []}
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
                  {i === 0 && " · " + l.address}
                  {l.floors && " · " + l.floors + " эт."}
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
