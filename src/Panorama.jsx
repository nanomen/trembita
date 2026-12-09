import React, { useEffect, useRef, useState } from "react";
import panos from "../data/panoramas.json";
import Icon from "./Icons.jsx";

// Rectilinear view of the equirectangular photograph. Horizontal wrapping keeps turns continuous.
function paint(canvas, source, view) {
  const c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height,
    frame = c.createImageData(w, h);
  const dst = frame.data,
    src = source.data.data,
    sw = source.width,
    sh = source.height,
    fx = w * 0.57;
  const co = Math.cos(view.pitch),
    si = Math.sin(view.pitch);
  for (let y = 0; y < h; y++) {
    const vy = (h / 2 - y) / fx,
      ry = vy * co + si,
      rz = co - vy * si;
    for (let x = 0; x < w; x++) {
      const vx = (x - w / 2) / fx;
      const lon = Math.atan2(vx, rz) + view.yaw,
        lat = Math.atan2(ry, Math.hypot(vx, rz));
      const u = ((Math.floor((lon / (2 * Math.PI) + 0.5) * sw) % sw) + sw) % sw,
        v = Math.max(
          0,
          Math.min(sh - 1, Math.floor((0.5 - lat / Math.PI) * sh)),
        );
      const a = (v * sw + u) * 4,
        b = (y * w + x) * 4;
      dst[b] = src[a];
      dst[b + 1] = src[a + 1];
      dst[b + 2] = src[a + 2];
      dst[b + 3] = 255;
    }
  }
  c.putImageData(frame, 0, 0);
}
export default function Panorama() {
  const [id, choose] = useState(0),
    [message, setMessage] = useState("");
  const pano = panos[id],
    canvas = useRef(),
    source = useRef(),
    view = useRef({ yaw: 0, pitch: 0.07 }),
    drag = useRef(null),
    raf = useRef(0);
  const redraw = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      if (canvas.current && source.current)
        paint(canvas.current, source.current, view.current);
    });
  };
  useEffect(() => {
    let alive = true;
    source.current = null;
    setMessage("Загружается панорама…");
    const im = new Image();
    im.onload = () => {
      if (!alive) return;
      const buf = document.createElement("canvas");
      buf.width = im.naturalWidth;
      buf.height = im.naturalHeight;
      const ctx = buf.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(im, 0, 0);
      source.current = {
        data: ctx.getImageData(0, 0, buf.width, buf.height),
        width: buf.width,
        height: buf.height,
      };
      view.current = { yaw: (pano.startU - 0.5) * Math.PI * 2, pitch: 0.095 };
      setMessage("");
      redraw();
    };
    im.onerror = () =>
      alive &&
      setMessage(
        "Файл панорамы недоступен. Оригинал можно открыть по ссылке под кадром.",
      );
    im.src = "./assets/pano-" + pano.id + ".jpg";
    return () => {
      alive = false;
      cancelAnimationFrame(raf.current);
    };
  }, [id]);
  const turn = (x, y = 0) => {
    view.current.yaw += x;
    view.current.pitch = Math.max(-1.1, Math.min(1.1, view.current.pitch + y));
    redraw();
  };
  return (
    <section className="panorama">
      <div className="pano-tabs">
        {panos.map((p, i) => (
          <button
            key={p.id}
            className={i === id ? "selected" : ""}
            aria-pressed={i === id}
            onClick={() => choose(i)}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="panoframe">
        <canvas
          tabIndex="0"
          aria-label={
            "Панорама 360 градусов, " +
            pano.label +
            ". Для поворота используй стрелки."
          }
          ref={canvas}
          width="640"
          height="300"
          onKeyDown={(e) => {
            if (e.key.startsWith("Arrow")) {
              e.preventDefault();
              turn(
                e.key === "ArrowRight"
                  ? 0.17
                  : e.key === "ArrowLeft"
                    ? -0.17
                    : 0,
                e.key === "ArrowUp" ? 0.13 : e.key === "ArrowDown" ? -0.13 : 0,
              );
            }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = [e.clientX, e.clientY];
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const [x, y] = drag.current;
            turn((x - e.clientX) * 0.005, (e.clientY - y) * 0.005);
            drag.current = [e.clientX, e.clientY];
          }}
          onLostPointerCapture={() => (drag.current = null)}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
        {message && <span className="pano-status">{message}</span>}
        <div className="pano-controls">
          <button onClick={() => turn(-0.28)} aria-label="Повернуть влево">
            ←
          </button>
          <span>360°</span>
          <button onClick={() => turn(0.28)} aria-label="Повернуть вправо">
            →
          </button>
        </div>
      </div>
      <div className="pano-caption">
        <b>{pano.address}</b>
        <span>
          10 апреля 2021 ·{" "}
          <a href={pano.url} target="_blank" rel="noreferrer">
            Maxfromhell / KartaView <Icon name="external" size={11} />
          </a>{" "}
          ·{" "}
          <a
            href="https://creativecommons.org/licenses/by-sa/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 4.0
          </a>
        </span>
      </div>
    </section>
  );
}
