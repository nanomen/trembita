import React, { useRef, useState, useEffect } from "react";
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

export default function Piano() {
  const [mode, setMode] = useState("ready"),
    [time, setTime] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const clock = useRef({ start: 0, elapsed: 0 }),
    played = useRef(new Set()),
    hits = useRef(0);
  const elapsed = () =>
    Math.min(concertLength, (performance.now() - clock.current.start) / 1000);
  function start(resume = false) {
    unlock();
    if (!resume) {
      played.current.clear();
      hits.current = 0;
      clock.current.elapsed = 0;
      setTime(0);
      setFeedback(null);
    }
    clock.current.start = performance.now() - clock.current.elapsed * 1000;
    setMode("play");
  }
  function pause() {
    clock.current.elapsed = elapsed();
    setTime(clock.current.elapsed);
    setMode("pause");
  }
  useEffect(() => {
    if (mode !== "play") return;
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
    const hidden = () => {
      if (document.hidden) pause();
    };
    frame = requestAnimationFrame(draw);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [mode]);
  function press(midi) {
    if (mode !== "play") return;
    const t = elapsed(),
      i = judgeNote(midi, t, played.current);
    pianoNote(midi);
    if (i >= 0) {
      played.current.add(i);
      hits.current++;
    }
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
  }
  const live = mode === "play" || mode === "pause",
    recent = feedback && time - feedback.t < 0.24;
  const chorus = time >= leadIn + 32 * beatSeconds;
  return (
    <section className="piano">
      <span className="eyebrow">БОНУС · АКТОВЫЙ ЗАЛ</span>
      <h2>В траве сидел кузнечик</h2>
      {mode === "ready" && (
        <p>Кликни или коснись клавиши, когда нота дойдёт до голубой линии.</p>
      )}
      <div className="piano-status">
        <b>
          {mode === "result"
            ? "Концерт окончен"
            : live
              ? chorus
                ? "Припев"
                : "Куплет"
              : "Куплет и припев"}
        </b>
        <span>
          {live || mode === "result"
            ? hits.current + " / " + score.length
            : Math.round(concertLength) + " секунд"}
        </span>
      </div>
      <div className="piano-roll" aria-hidden="true">
        {score.map((n, i) => {
          const distance = n.time - time;
          if (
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
              {key.label}
            </i>
          );
        })}
        {recent && live && <output>{feedback.text}</output>}
      </div>
      <div className="piano-keys" aria-label="Пианино">
        {pianoKeys.map((k) => (
          <button
            key={k.midi}
            aria-label={k.label}
            disabled={!live || mode === "pause"}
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
        {mode === "result" && (
          <>
            <b>
              Сыграно вовремя: {hits.current} из {score.length}
            </b>
            <button className="secondary" onClick={() => start()}>
              Сыграть ещё раз
            </button>
          </>
        )}
      </div>
    </section>
  );
}
