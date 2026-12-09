import React, { useEffect, useRef } from "react";
import { renderGame, route } from "./art.js";
import { H, W, LEVELS, HEROES, limit, blank, nearAmp } from "./world.js";
import { bossCues } from "./bosses.js";
import { sectionAt } from "./levels.js";
import { tone, unlock } from "./sound.js";
import { RouteMap } from "./RouteMap.jsx";
import { progressAt } from "./geography.js";
import Icon from "./Icons.jsx";
import Piano from "./Piano.jsx";
const bindings = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  Space: "jump",
  KeyZ: "hit",
  KeyJ: "hit",
  KeyX: "chord",
  KeyK: "chord",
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
  openMap,
  panelOpen,
}) {
  const canvas = useRef(null),
    ampMarker = useRef(null),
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
      if (ampMarker.current && s.amp)
        ampMarker.current.style.setProperty(
          "--amp-x",
          (100 * (s.amp.x - camera.current)) / W + "%",
        );
      if (canvas.current)
        renderGame(
          canvas.current,
          { ...s, players, enemies },
          camera.current,
          now / 1000,
        );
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
  }, [index, state.round]);
  useEffect(() => {
    if (phase === "won") return;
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
      if (phase !== "playing") return;
      if (bindings[e.code]) {
        e.preventDefault();
        if (!e.repeat) {
          unlock();
          input(bindings[e.code], true);
        }
      }
    };
    const up = (e) => {
      if (bindings[e.code]) {
        if (phase === "playing") e.preventDefault();
        input(bindings[e.code], false);
      }
    };
    const hidden = () => {
      if (document.hidden) release();
    };
    if (phase === "playing") canvas.current?.focus({ preventScroll: true });
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    release();
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
      release();
    };
  }, [phase, send]);
  const pressHandlers = (action) => ({
    onPointerDown(e) {
      e.preventDefault();
      unlock();
      e.currentTarget.setPointerCapture(e.pointerId);
      input(action, true);
    },
    onPointerUp: () => input(action, false),
    onPointerCancel: () => input(action, false),
    onLostPointerCapture() {
      if (keys.current[action]) input(action, false);
    },
    onClick(e) {
      if (e.detail === 0) {
        unlock();
        input(action, true);
        input(action, false);
      }
    },
  });
  const touch = (action, label) => (
    <button aria-label={label} {...pressHandlers(action)}>
      {label}
    </button>
  );
  const boss = state.enemies.find((e) => e.boss);
  const landmark = route.landmarks?.find(
    (l) =>
      l.level === index &&
      Math.abs(l.position - progressAt(index, player.x)) < 0.075,
  );
  const section = sectionAt(level, player.x);
  const obstacle = level.terrain.find(
    (o) => o.x + o.width >= player.x - 5 && o.x < player.x + 82,
  );
  const nearbyBox = state.boxes.some(
    (b) => Math.abs(b.x - player.x) < 65 && player.charge < 100,
  );
  const nearbyEnemies = state.enemies.filter(
    (e) => Math.abs(e.x - player.x) < 225,
  );
  const vinyl = nearbyEnemies.some((e) => e.type === "vinyl");
  const terrainHint = {
    landing: "На площадку можно запрыгнуть",
    car: "Обойди машину или запрыгни на крышу",
    rail: "Перепрыгни ограждение",
    case: "Обойди кофр или перепрыгни его",
    gap: "Прыгай через разрыв в настиле",
    soundcheck: "Янтарный свет — скоро импульс. Уйди в сторону или прыгни",
  };
  const inRange = nearAmp(state, player);
  const showAmp = state.amp && (boss || Math.abs(state.amp.x - player.x) < 215);
  const ampHelp = player.plugged
    ? Math.abs(player.x - state.amp.x) > 165
      ? "Кабель натянут · подойди ближе к комбику"
      : "Гитара подключена · держи C для серии волн"
    : inRange
      ? "Нажми C или кнопку над комбиком"
      : state.amp?.x < player.x
        ? "← Комбик слева"
        : "Комбик справа →";
  const healing =
    player.hp < 100 &&
    state.health.some((b) => !b.used && Math.abs(player.x - b.x) < 62);
  const moth = nearbyEnemies.find((e) => e.type === "moth");
  const fish = nearbyEnemies.some((e) => e.type === "fish");
  const jumpingBoss = boss && ["crouch", "jump"].includes(boss.move);
  const bossHint =
    boss?.move === "rev"
      ? bossCues[3]
      : boss?.move === "recover"
        ? "Босс переводит дух · атакуй"
        : jumpingBoss
          ? index === 0 &&
            boss.calls &&
            (boss.calls >= 2 || boss.hp >= boss.max / 2)
            ? "Отойди от места посадки"
            : bossCues[index]
          : null;
  const boat = nearbyEnemies.some((e) => e.boatId || e.entrance?.boat);
  const dog = state.dogs.some(
    (d) => d.mode === "bark" && Math.abs(d.x - player.x) < 110,
  );
  function actionHint() {
    if (bossHint) return bossHint;
    if (showAmp) return ampHelp;
    if (player.riding && obstacle)
      return "Смени полосу · столкновение снимает треть здоровья";
    if (healing) return "Подойди к зелёному кресту · до +40 здоровья";
    if (boat) return "Десант с катера · отойди от метки";
    if (dog) return "Собака сорвалась · смени полосу";
    if (moth)
      return moth.flight === "ground"
        ? "Кассетная моль сложила крылья · бей гитарой"
        : "Кассетная моль · отойди от метки и бей после посадки";
    if (fish) return "Рыба набирает воду · перепрыгни плевок или смени полосу";
    if (nearbyBox) return "Подбери бокс с молнией · +60 к суперудару";
    if (vinyl) return "Винильщик бросает пластинку · смени линию";
    if (obstacle && terrainHint[obstacle.kind])
      return terrainHint[obstacle.kind];
    if (landmark) return landmark.name;
    return player.riding
      ? "Мотозаезд · объезжай преграды"
      : "Вперёд по маршруту";
  }
  const scene = (
    <canvas
      ref={canvas}
      tabIndex={-1}
      width={W}
      height={H}
      aria-label={
        phase === "won"
          ? "Два Лёхи играют на гитарах в актовом зале"
          : "Игровая сцена"
      }
    />
  );
  return (
    <section className="live-game">
      <div className="live-top">
        <div>
          <span className="eyebrow">
            УРОВЕНЬ 0{index + 1} / {String(LEVELS.length).padStart(2, "0")} ·{" "}
            {section.name}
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
          {phase !== "won" && (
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
          )}
        </div>
      </div>
      <div className="stage-screen">
        {phase === "won" ? (
          <Piano blocked={panelOpen} restart={() => send({ type: "restart" })}>
            {scene}
          </Piano>
        ) : (
          scene
        )}
        {showAmp && player.hp > 0 && phase === "playing" && (
          <button
            ref={ampMarker}
            className={"amp-marker" + (player.plugged ? " connected" : "")}
            disabled={!inRange && !player.plugged}
            aria-label={
              player.plugged ? "Звуковая волна" : "Подключить гитару к комбику"
            }
            {...pressHandlers("shoot")}
          >
            <kbd>C</kbd>
            {player.plugged ? "Волна" : inRange ? "Подключить" : "Комбик"}
          </button>
        )}
        {phase !== "won" && (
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
                  <div
                    className="charge"
                    title={"Суперудар · " + p.charge + "%"}
                  >
                    <i style={{ width: p.charge + "%" }} />
                  </div>
                  <small>
                    {p.charge >= 100
                      ? "СУПЕР ГОТОВ"
                      : "СУПЕР " + p.charge + "%"}
                  </small>
                </div>
              </div>
            ))}
          </div>
        )}
        {boss && phase === "playing" && (
          <div className="boss-hud">
            <b>{level.boss}</b>
            <div className="health">
              <i style={{ width: (100 * boss.hp) / boss.max + "%" }} />
            </div>
          </div>
        )}
        {phase !== "playing" && phase !== "won" && (
          <div className="stage-overlay">
            <span className="eyebrow">ЛЕХИ НА РАЙОНЕ</span>
            <h2>
              {
                {
                  paused: "Пауза",
                  clear: "Уровень пройден",
                  lost: "Усилители замолчали",
                }[phase]
              }
            </h2>
            <p>
              {phase === "clear"
                ? index === 2
                  ? "Глушитель повержен. Лёхи заводят мотоциклы и едут в школу."
                  : level.boss +
                    " повержен. Дальше — " +
                    LEVELS[index + 1]?.short +
                    "."
                : phase === "lost"
                  ? "Попробуй ещё раз с начала этого уровня."
                  : state.players.length === 2
                    ? "Игра приостановлена для обоих музыкантов."
                    : "Передышка перед следующим риффом."}
            </p>
            <div className="actions">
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
              <button className="secondary" onClick={leave}>
                В меню
              </button>
            </div>
          </div>
        )}
      </div>
      {phase !== "won" && (
        <div className="live-strip">
          <span>
            <Icon name={state.locked ? "bolt" : "arrow"} size={15} />
            {player.hp ? actionHint() : "Ждём окончания уровня"}
          </span>
          <span>
            {Math.floor(100 * progressAt(index, player.x))}% · {player.score}{" "}
            ОЧК.
          </span>
        </div>
      )}
      {!!voice.note && (
        <p className="mic-note" role="status">
          {voice.note}{" "}
          {voice.note.includes("Слушать") && (
            <button onClick={listen}>Слушать</button>
          )}
        </p>
      )}
      {phase !== "won" && (
        <div className="touch-controls">
          <div className="dpad">
            {touch("left", "←")}
            {touch("up", "↑")}
            {touch("down", "↓")}
            {touch("right", "→")}
          </div>
          <div>
            {!player.riding && touch("jump", "Прыжок")}
            {touch("hit", "Удар")}
            {touch("chord", "Супер")}
            {showAmp &&
              (player.plugged || inRange) &&
              touch("shoot", player.plugged ? "Волна" : "Подключить")}
          </div>
        </div>
      )}
      <div className="game-footer">
        <button
          className="mini-map"
          onClick={openMap}
          aria-label="Открыть карту текущего уровня"
        >
          <RouteMap stage={index} players={state.players} compact />
          <span>Карта района</span>
        </button>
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
