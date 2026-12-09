import React, { useEffect, useRef } from "react";
import { renderGame, route } from "./art.js";
import { H, W, LEVELS, HEROES, limit, blank, nearAmp } from "./world.js";
import { sectionAt } from "./levels.js";
import { tone } from "./sound.js";
import Icon from "./Icons.jsx";
const bindings = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  Space: "jump",
  KeyZ: "hit",
  KeyJ: "hit",
  KeyX: "chord",
  KeyK: "chord",
  KeyE: "plug",
  KeyC: "shoot",
};
export default function Game({
  state,
  me,
  send,
  leave,
  voice,
  voiceAction,
  listen,
  offline,
}) {
  const canvas = useRef(null),
    latest = useRef(state),
    keys = useRef(blank()),
    camera = useRef(null);
  latest.current = state;
  const phase = state.phase,
    level = LEVELS[state.level],
    player = state.players.find((p) => p.id === me) || state.players[0];
  const index = state.level;
  const input = (action, on) => {
    keys.current = { ...keys.current, [action]: on };
    send({ type: "input", keys: keys.current });
  };
  useEffect(() => {
    let frame,
      seenFx = 0,
      lastTime = performance.now(),
      display = new Map();
    const draw = (now) => {
      const s = latest.current,
        dt = Math.min(0.09, (now - lastTime) / 1000);
      lastTime = now;
      const focus = s.players.filter((p) => p.hp > 0);
      const group = focus.length ? focus : s.players;
      const target = limit(
        group.reduce((a, p) => a + p.x, 0) / Math.max(1, group.length) -
          W * 0.43,
        0,
        LEVELS[s.level].length - W,
      );
      camera.current =
        camera.current === null
          ? target
          : camera.current +
            (target - camera.current) * (1 - Math.exp(-12 * dt));
      const smooth = (p) => {
        const old = display.get(p.id),
          v = { ...p };
        if (old && s.phase === "playing")
          for (const k of ["x", "y", "z"])
            if (typeof p[k] === "number")
              v[k] = old[k] + (p[k] - old[k]) * (1 - Math.exp(-32 * dt));
        return v;
      };
      const players = s.players.map(smooth),
        enemies = s.enemies.map(smooth);
      display = new Map([...players, ...enemies].map((p) => [p.id, p]));
      if (canvas.current)
        renderGame(canvas.current, { ...s, players, enemies }, camera.current);
      for (const f of s.fx)
        if (f.id > seenFx) {
          tone(f.type);
          seenFx = f.id;
        }
      frame = requestAnimationFrame(draw);
    };
    camera.current = null;
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [index]);
  useEffect(() => {
    const release = () => {
      keys.current = blank();
      send({ type: "input", keys: keys.current });
    };
    const down = (e) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.target.isContentEditable || e.target.tagName === "INPUT") return;
      if (e.code === "Escape") {
        e.preventDefault();
        if (!e.repeat && ["playing", "paused"].includes(phase))
          send({ type: phase === "playing" ? "pause" : "resume" });
        return;
      }
      if (
        phase !== "playing" ||
        (e.target.tagName === "BUTTON" &&
          (e.code === "Space" || e.code === "Enter"))
      )
        return;
      if (bindings[e.code]) {
        e.preventDefault();
        if (!e.repeat) input(bindings[e.code], true);
      }
    };
    const up = (e) => {
      if (bindings[e.code]) {
        if (phase === "playing") e.preventDefault();
        input(bindings[e.code], false);
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    release();
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
      release();
    };
  }, [phase, send]);
  const touch = (action, label) => (
    <button
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        input(action, true);
      }}
      onPointerUp={() => input(action, false)}
      onPointerCancel={() => input(action, false)}
      onLostPointerCapture={() => {
        if (keys.current[action]) input(action, false);
      }}
    >
      {label}
    </button>
  );
  const boss = state.enemies.find((e) => e.boss);
  const landmark = route.landmarks?.find(
    (l) =>
      l.level === index &&
      Math.abs(l.position - player.x / level.length) < 0.075,
  );
  const section = sectionAt(level, player.x);
  const obstacle = level.terrain.find(
    (o) => o.x + o.width >= player.x - 5 && o.x < player.x + 82,
  );
  const nearbyBox = state.boxes.some(
    (b) => Math.abs(b.x - player.x) < 65 && player.charge < 100,
  );
  const vinyl = state.enemies.some((e) => e.type === "vinyl");
  const terrainHint = {
    car: "Обойди машину или запрыгни на крышу",
    rail: "Перепрыгни ограждение",
    case: "Обойди кофр или перепрыгни его",
    gap: "Прыгай через разрыв в настиле",
    soundcheck: "Янтарный свет — скоро импульс. Уйди в сторону или прыгни",
  };
  const ampHelp = player.plugged
    ? "C · Звуковая волна  /  E · Отсоединиться"
    : nearAmp(state, player)
      ? "E · Подключить гитару к комбику"
      : "Босс · Доберись до комбика";
  const action = boss
    ? ampHelp
    : nearbyBox
      ? "Подбери бокс с молнией · +60 к суперудару"
      : vinyl
        ? "Винильщик бросает пластинку · смени линию или прыгни"
        : state.locked
          ? "Разберись с шумовой бандой"
          : obstacle
            ? terrainHint[obstacle.kind]
            : landmark
              ? landmark.name
              : "Вперёд по маршруту";
  return (
    <section className="live-game">
      <div className="live-top">
        <div>
          <span className="eyebrow">
            УРОВЕНЬ 0{index + 1} / 03 · {section.name}
          </span>
          <h2>{level.title}</h2>
        </div>
        <div className="game-buttons">
          {!__SOLO_ONLY__ && (
            <button
              className={"icon-btn " + (voice.on ? "active" : "")}
              title={voice.on ? "Выключить микрофон" : "Включить микрофон"}
              aria-label={voice.on ? "Выключить микрофон" : "Включить микрофон"}
              disabled={voice.busy || offline}
              onClick={(e) => {
                voiceAction();
                e.currentTarget.blur();
              }}
            >
              <Icon name={voice.on ? "mic" : "micOff"} />
            </button>
          )}
          <button
            className="icon-btn"
            aria-label={phase === "paused" ? "Продолжить" : "Пауза"}
            disabled={!["paused", "playing"].includes(phase)}
            onClick={(e) => {
              send({ type: phase === "paused" ? "resume" : "pause" });
              e.currentTarget.blur();
            }}
          >
            <Icon name={phase === "paused" ? "play" : "pause"} />
          </button>
        </div>
      </div>
      <div className="stage-screen">
        <canvas ref={canvas} width={W} height={H} aria-label="Игровая сцена" />
        <div className="hud">
          {state.players.map((p) => (
            <div key={p.id} className="player-hud">
              <span
                className="hud-id"
                style={{ background: HEROES[p.hero].color }}
              >
                {p.hero === "ch" ? "Ч" : "Л"}
              </span>
              <div>
                <b>
                  {HEROES[p.hero].name} {p.id === me ? "· ТЫ" : ""}
                </b>
                <div className="health">
                  <i
                    style={{
                      width: p.hp + "%",
                      background: HEROES[p.hero].color,
                    }}
                  />
                </div>
                <div className="charge" title={"Суперудар · " + p.charge + "%"}>
                  <i style={{ width: p.charge + "%" }} />
                </div>
                <small>
                  {p.charge >= 100
                    ? "X · СУПЕР ГОТОВ"
                    : "СУПЕР " + p.charge + "%"}
                </small>
              </div>
            </div>
          ))}
        </div>
        {boss && phase === "playing" && (
          <div className="boss-hud">
            <b>{level.boss}</b>
            <div className="health">
              <i style={{ width: (100 * boss.hp) / boss.max + "%" }} />
            </div>
          </div>
        )}
        {phase !== "playing" && (
          <div className="stage-overlay">
            <span className="eyebrow">ЛЕХИ НА РАЙОНЕ</span>
            <h2>
              {
                {
                  paused: "Пауза",
                  clear: "Уровень пройден",
                  lost: "Усилители замолчали",
                  won: "Район снова звучит!",
                }[phase]
              }
            </h2>
            <p>
              {phase === "clear"
                ? level.boss +
                  " повержен. Дальше — " +
                  LEVELS[index + 1]?.short +
                  "."
                : phase === "won"
                  ? "Глушитель повержен. Концерт на набережной начинается!"
                  : phase === "lost"
                    ? "Попробуй ещё раз с начала этого уровня."
                    : state.players.length === 2
                      ? "Игра приостановлена для обоих музыкантов."
                      : "Передышка перед следующим риффом."}
            </p>
            <div className="actions">
              {phase !== "won" && (
                <button
                  className="primary"
                  onClick={() =>
                    send({
                      type: { paused: "resume", clear: "next", lost: "retry" }[
                        phase
                      ],
                    })
                  }
                >
                  <Icon name="play" size={14} />
                  {phase === "paused"
                    ? "Продолжить"
                    : phase === "lost"
                      ? "Попробовать снова"
                      : "Дальше"}
                </button>
              )}
              <button className="secondary" onClick={leave}>
                В меню
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="live-strip">
        <span>
          <Icon name={state.locked ? "bolt" : "arrow"} size={15} />
          {player.hp ? action : "Ждём окончания уровня"}
        </span>
        <span>
          {Math.floor((100 * player.x) / level.length)}% · {player.score} ОЧК.
        </span>
      </div>
      {!!voice.note && (
        <p className="mic-note" role="status">
          {voice.note}{" "}
          {voice.note.includes("Слушать") && (
            <button onClick={listen}>Слушать</button>
          )}
        </p>
      )}
      <div className="touch-controls">
        <div className="dpad">
          {touch("left", "←")}
          {touch("up", "↑")}
          {touch("down", "↓")}
          {touch("right", "→")}
        </div>
        <div>
          {touch("jump", "Прыжок")}
          {touch("hit", "Удар")}
          {touch("chord", "Супер")}
          {boss && touch("plug", player.plugged ? "Откл." : "Комбик")}
          {boss && touch("shoot", "Волна")}
        </div>
      </div>
      <div className="game-footer">
        <span className="connect">
          <i className={offline ? "off" : ""} />
          {offline
            ? "Локальная игра"
            : state.players.length === 2
              ? "Дуэт в сборе"
              : "Партия открыта · 1/2"}
        </span>
        {!__SOLO_ONLY__ && (
          <span>{voice.on ? "Микрофон включён" : "Микрофон выключен"}</span>
        )}
        <button
          onClick={() => {
            if (phase === "playing") send({ type: "pause" });
            else leave();
          }}
        >
          {phase === "playing" ? "Меню паузы" : "Выйти из партии"}
        </button>
      </div>
    </section>
  );
}
