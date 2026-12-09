import React, { useCallback, useEffect, useRef, useState } from "react";
import Modal from "./Modal.jsx";
import { pianoNote, unlock } from "./sound.js";
import {
  beatSeconds,
  concertLength,
  hitWindow,
  judgeNote,
  leadIn,
  pianoKeys,
  score,
} from "./pianoScore.js";

const orderedKeys = [...pianoKeys].sort((a, b) => a.midi - b.midi);

export default function Piano({ children, blocked, restart }) {
  const [mode, setMode] = useState("invite"),
    [time, setTime] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const clock = useRef({ start: 0, elapsed: 0 }),
    played = useRef(new Set());
  const elapsed = useCallback(
    () =>
      Math.min(concertLength, (performance.now() - clock.current.start) / 1000),
    [],
  );

  function start(resume = false) {
    unlock();
    if (!resume) {
      played.current.clear();
      clock.current.elapsed = 0;
      setTime(0);
      setFeedback(null);
    }
    clock.current.start = performance.now() - clock.current.elapsed * 1000;
    setMode("play");
  }
  const pause = useCallback(() => {
    clock.current.elapsed = elapsed();
    setTime(clock.current.elapsed);
    setMode("pause");
  }, [elapsed]);

  const press = useCallback(
    (midi) => {
      if (mode !== "play" || blocked) return;
      const t = elapsed(),
        i = judgeNote(midi, t, played.current);
      pianoNote(midi);
      if (i >= 0) played.current.add(i);
      setFeedback({
        midi,
        t,
        text:
          i < 0
            ? "Мимо"
            : Math.abs(score[i].time - t) < 0.075
              ? "Точно!"
              : "В такт",
      });
      setTime(t);
    },
    [mode, blocked, elapsed],
  );

  useEffect(() => {
    if (mode !== "play") return;
    if (blocked) {
      pause();
      return;
    }
    let frame;
    function draw() {
      const t = elapsed();
      setTime(t);
      if (t >= concertLength) {
        setMode("result");
        return;
      }
      frame = requestAnimationFrame(draw);
    }
    function keyDown(event) {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey)
        return;
      const key = pianoKeys.find((k) => event.code === "Key" + k.key);
      if (!key) return;
      event.preventDefault();
      if (!event.repeat) press(key.midi);
    }
    const hidden = () => {
      if (document.hidden) pause();
    };
    frame = requestAnimationFrame(draw);
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("keydown", keyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("keydown", keyDown);
    };
  }, [mode, blocked, elapsed, pause, press]);

  const live = mode === "play" || mode === "pause";
  const ended = mode === "result" || mode === "finished";
  const recent = feedback && time - feedback.t < 0.24;
  const chorus = time >= leadIn + 32 * beatSeconds;
  return (
    <section
      className={"piano" + (mode === "invite" ? " piano-invite" : "")}
      aria-label="Концерт в актовом зале"
    >
      <div className="piano-caption">
        <h2>В траве сидел кузнечик</h2>
        <div className="piano-status">
          <b>
            {ended
              ? "Концерт окончен"
              : live
                ? chorus
                  ? "Припев"
                  : "Куплет"
                : "Куплет и припев"}
          </b>
          <span>
            {live || ended
              ? played.current.size + " / " + score.length
              : Math.round(concertLength) + " секунд"}
          </span>
        </div>
      </div>
      <div className="piano-stage">
        {children}
        <div className="piano-roll" aria-hidden="true">
          {score.map((n, i) => {
            const distance = n.time - time;
            if (
              !live ||
              distance > leadIn ||
              distance < -hitWindow ||
              played.current.has(i)
            )
              return null;
            const key = pianoKeys.find((k) => k.midi === n.midi);
            return (
              <i
                key={i}
                className={key.black ? "accidental" : ""}
                style={{
                  left: ((key.column + 0.5) * 100) / 6 + "%",
                  bottom: (distance / leadIn) * 100 + "%",
                }}
              >
                <b>{key.key}</b> {key.label}
              </i>
            );
          })}
          {recent && live && <output>{feedback.text}</output>}
        </div>
        <div className="piano-keys" role="group" aria-label="Пианино">
          {pianoKeys.map((k) => (
            <button
              key={k.midi}
              aria-label={k.label}
              aria-keyshortcuts={k.key}
              title={k.label + " — " + k.key + " / " + k.ru}
              disabled={mode !== "play" || blocked}
              className={
                (k.black ? "black " : "white ") +
                (recent && feedback.midi === k.midi ? "pressed" : "")
              }
              style={{ left: ((k.column + 0.5) * 100) / 6 + "%" }}
              onPointerDown={(e) => {
                if (e.button === 0) {
                  e.preventDefault();
                  press(k.midi);
                }
              }}
              onClick={(e) => {
                if (e.detail === 0) press(k.midi);
              }}
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>
      <div className="piano-bindings">
        <h3>
          Клавиши <span>EN / RU</span>
        </h3>
        <ul>
          {orderedKeys.map((k) => (
            <li key={k.midi}>
              <kbd>
                {k.key} / {k.ru}
              </kbd>
              <span>{k.label}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="piano-actions">
        {mode === "ready" && (
          <button className="primary" onClick={() => start()}>
            Начать концерт
          </button>
        )}
        {mode === "play" && (
          <button className="secondary" onClick={pause}>
            Пауза
          </button>
        )}
        {mode === "pause" && (
          <button className="primary" onClick={() => start(true)}>
            Продолжить концерт
          </button>
        )}
        {mode === "finished" && (
          <div className="actions">
            <button className="primary" onClick={restart}>
              Начать игру заново
            </button>
            <button className="secondary" onClick={() => start()}>
              Сыграть ещё раз
            </button>
          </div>
        )}
      </div>
      {mode === "result" && !blocked && (
        <Modal title="Зрители в восторге!" close={() => setMode("finished")}>
          <h2>Зрители в восторге!</h2>
          <p>
            Сыграно вовремя: {played.current.size} из {score.length}
          </p>
          <button autoFocus className="primary" onClick={restart}>
            Начать игру заново
          </button>
        </Modal>
      )}
      {mode === "invite" && !blocked && (
        <Modal
          title="Ура, а теперь даём концерт!"
          close={() => setMode("ready")}
        >
          <h2>Ура, а теперь даём концерт!</h2>
          <p>
            Лёхи на сцене. Когда нота дойдёт до голубой линии, нажми указанную
            клавишу или коснись её на пианино.
          </p>
          <button autoFocus className="primary" onClick={() => start()}>
            Начать концерт
          </button>
        </Modal>
      )}
    </section>
  );
}
