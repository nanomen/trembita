import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/rubik/cyrillic-900-italic.css";
import "@fontsource/rubik/latin-900-italic.css";
import "@fontsource/rubik/cyrillic-700.css";
import "@fontsource/rubik/latin-700.css";
import "@fontsource/ibm-plex-mono/cyrillic-500.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./style.css";
import Icon from "./Icons.jsx";
import Game from "./Game.jsx";
import Piano from "./Piano.jsx";
import { MapPanel } from "./Map.jsx";
import { Voice } from "./voice.js";
import { enable, unlock, tone, playMusic, pauseMusic } from "./sound.js";
import {
  HEROES,
  LEVELS,
  newGame,
  addPlayer,
  resetLevel,
  queueInput,
  tick,
} from "./world.js";

function Modal({ close, children, wide = false, title }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      className={wide ? "wide" : ""}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
    >
      <button className="close" aria-label="Закрыть" onClick={close}>
        <Icon name="close" size={19} />
      </button>
      {children}
    </dialog>
  );
}
function Guide() {
  return (
    <>
      <div className="eyebrow">
        <Icon name="key" size={15} /> КЛАВИАТУРА
      </div>
      <h2>Управление</h2>
      <div className="guide">
        {[
          ["← ↑ ↓ →", "Движение по улице и в глубину сцены"],
          ["Z / J", "Удар гитарой"],
          [
            "X / K",
            "Суперудар при полном заряде: круговая «Полная трембита» или направленный «Перегруз»",
          ],
          ["Пробел", "Прыжок пешком"],
          [
            "↑ ↓ / → ←",
            "Мотоцикл у школы едет сам. Вверх и вниз — смена полосы, вправо — газ, влево — тормоз. У школьного входа герой оставляет мотоцикл и идёт пешком.",
          ],
          [
            "C",
            "У комбика нажми C для подключения и первой волны. Удерживай для серии. Кабель снимается, когда отойдёшь.",
          ],
          ["Esc", "Пауза и продолжение"],
        ].map(([k, v]) => (
          <div key={k}>
            <kbd>{k}</kbd>
            <span>{v}</span>
          </div>
        ))}
      </div>
      <p className="hint">
        На сенсорном экране кнопки появляются под сценой. Чтобы нанести удар,
        встань на одну линию с противником и повернись к нему. Боксы с молнией
        подбираются при касании и добавляют до 60 единиц к заряду суперудара.
      </p>
    </>
  );
}
function Cards({ select }) {
  return (
    <section className="route-section">
      <div className="section-title">
        <div>
          <span className="section-rule" />
          <h2>Уровни</h2>
        </div>
      </div>
      <div className="cards">
        {LEVELS.map((l, i) => (
          <button
            className={"route-card card-" + i}
            key={l.asset}
            aria-label={"Играть · " + l.title}
            onClick={() => select(i)}
          >
            <div
              className="thumb"
              style={{ backgroundImage: "url(./assets/" + l.asset + ".jpg)" }}
            />
            <div className="card-text">
              <span className="eyebrow">УРОВЕНЬ 0{i + 1}</span>
              <strong>{l.short}</strong>
              <small>Босс · {l.boss}</small>
            </div>
            <span className="card-arrow">
              <Icon name="arrow" size={13} />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
function Landing({ start, duo, games, concert }) {
  return (
    <>
      <section className="cover">
        <img
          src="./assets/cover.webp"
          alt="Леха Ч и Леха Л с гитарами на берегу Марьинских прудов, один с акустической «Трембитой», второй с красной Gibson SG"
        />
        <div className="cover-shade" />
        <div className="cover-body">
          <h1>
            <span className="title-lekhi">ЛЕХИ</span>
            <br />
            <em>НА РАЙОНЕ</em>
            <small>или полная трембита</small>
          </h1>
          <p>
            Два друга. Две гитары. Когда шумовая банда захватывает Марьино, Лехи
            выходят на улицу вернуть району звук.
          </p>
          <div className="actions">
            <button className="primary" onClick={() => start(0)}>
              <Icon name="play" size={16} />
              Начать игру
            </button>
            {!__SOLO_ONLY__ && (
              <button className="secondary" onClick={duo}>
                <Icon name="users" size={19} />
                Играть вдвоём{games > 0 && <i className="room-dot" />}
              </button>
            )}
          </div>
        </div>
      </section>
      <Cards select={start} />
      <button className="bonus-entry secondary" onClick={concert}>
        <Icon name="music" size={17} /> Бонус · Концерт на пианино
      </button>
    </>
  );
}
function CharacterSelect({ hero, setHero, start, duo, level }) {
  return (
    <>
      <span className="eyebrow">
        <Icon name="guitar" size={15} />{" "}
        {duo ? "Партия для двоих" : LEVELS[level].title}
      </span>
      <h2>Выбери гитариста</h2>
      <div className="heroes">
        {Object.entries(HEROES).map(([id, h]) => (
          <button
            key={id}
            aria-pressed={hero === id}
            className={"hero-choice " + (hero === id ? "selected" : "")}
            onClick={() => setHero(id)}
          >
            <div
              className={"portrait portrait-" + id}
              style={{ backgroundImage: "url(./assets/cover.webp)" }}
            />
            <div>
              <strong>{h.name}</strong>
              <small>{h.instrument}</small>
            </div>
            <span className="choice-tick">{hero === id ? "✓" : "○"}</span>
          </button>
        ))}
      </div>
      <p className="hint">
        {__SOLO_ONLY__
          ? hero === "ch"
            ? "Суперудар «Полная трембита» задевает врагов вокруг Лехи Ч."
            : "Суперудар «Перегруз» бьёт далеко перед Лехой Л."
          : duo
            ? "Второй музыкант сможет присоединиться через «Играть вдвоём»."
            : "К твоей партии может присоединиться второй музыкант."}
      </p>
      <button className="primary full" onClick={start}>
        <Icon name="play" size={15} />
        Выйти на район
      </button>
    </>
  );
}
function App() {
  const [panel, setPanel] = useState(null),
    [mapStage, setMapStage] = useState(0),
    [startLevel, setStartLevel] = useState(0),
    [hero, setHero] = useState("ch");
  const [net, setNet] = useState("connecting"),
    [games, setGames] = useState([]),
    [state, setState] = useState(null),
    [me, setMe] = useState("");
  const [notice, setNotice] = useState(""),
    [voice, setVoice] = useState({ on: false, busy: false, note: "" });
  const [sound, setSound] = useState(() => {
    try {
      return localStorage.getItem("lekhi-sound") !== "off";
    } catch {
      return true;
    }
  });
  const [music, setMusic] = useState(() => {
    try {
      return (
        (localStorage.getItem("lekhi-music") ??
          localStorage.getItem("lekhi-sound")) !== "off"
      );
    } catch {
      return true;
    }
  });
  const phase = state?.phase;
  const onStage = phase === "won" && panel !== "concert";
  useEffect(() => {
    try {
      localStorage.setItem("lekhi-music", music ? "on" : "off");
    } catch {}
    function sync() {
      if ((phase === "playing" || onStage) && !document.hidden) {
        unlock();
        if (music) {
          playMusic();
          return;
        }
      }
      pauseMusic(!phase || phase === "won" || phase === "lost");
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      pauseMusic();
    };
  }, [phase, music, onStage]);
  const [local, setLocal] = useState(false),
    sock = useRef(null),
    localGame = useRef(null),
    localKeys = useRef(new Map()),
    vc = useRef(null),
    playing = useRef(false);
  const send = useCallback((m) => {
    if (m instanceof ArrayBuffer) {
      if (
        sock.current?.readyState === WebSocket.OPEN &&
        sock.current.bufferedAmount < 24000
      )
        sock.current.send(m);
      return;
    }
    const g = localGame.current;
    if (g) {
      if (m.type === "input") queueInput(localKeys.current, "local", m.keys);
      if (m.type === "pause" && g.phase === "playing") g.phase = "paused";
      if (m.type === "resume" && g.phase === "paused") g.phase = "playing";
      if (m.type === "next" && g.phase === "clear")
        localGame.current = resetLevel(g, g.level + 1);
      if (m.type === "retry" && g.phase === "lost")
        localGame.current = resetLevel(g, g.level);
      if (m.type !== "input") {
        localKeys.current.clear();
        setState(structuredClone(localGame.current));
      }
    } else if (sock.current?.readyState === WebSocket.OPEN)
      sock.current.send(JSON.stringify(m));
  }, []);
  useEffect(() => {
    enable(sound);
    try {
      localStorage.setItem("lekhi-sound", sound ? "on" : "off");
    } catch {}
  }, [sound]);
  useEffect(() => {
    let gone = false,
      retry,
      chain = Promise.resolve();
    const voiceClient = __SOLO_ONLY__ ? null : new Voice(send, setVoice);
    vc.current = voiceClient;
    function connect() {
      const url =
        (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/ws";
      const ws = new WebSocket(url);
      ws.binaryType = "arraybuffer";
      sock.current = ws;
      ws.onopen = () => {
        if (!gone) setNet("online");
      };
      ws.onmessage = (e) => {
        if (gone) return;
        if (e.data instanceof ArrayBuffer) {
          voiceClient.receive(e.data);
          return;
        }
        let m;
        try {
          m = JSON.parse(e.data);
        } catch {
          return;
        }
        if (m.type === "lobby") setGames(m.games);
        if (m.type === "joined") {
          voiceClient.stop();
          setMe(m.id);
          playing.current = true;
          setPanel(null);
          setLocal(false);
          setNotice("");
          tone("start");
          window.scrollTo(0, 0);
        }
        if (m.type === "state") setState(m.state);
        if (m.type === "notice") setNotice(m.text);
        if (
          m.type === "voice-peer" ||
          m.type === "voice" ||
          m.type === "voice-left"
        ) {
          chain = chain
            .then(() =>
              m.type === "voice-peer"
                ? voiceClient.connect(m)
                : m.type === "voice-left"
                  ? voiceClient.stop()
                  : voiceClient.signal(m),
            )
            .catch(() => voiceClient.status());
        }
      };
      ws.onclose = () => {
        if (gone) return;
        setNet("offline");
        setGames([]);
        voiceClient.stop();
        if (playing.current && !localGame.current) {
          playing.current = false;
          setState(null);
          setNotice(
            "Соединение с игровой партией прервано. Можно начать новую игру.",
          );
        }
        retry = setTimeout(connect, 3500);
      };
    }
    if (!__SOLO_ONLY__) connect();
    const timer = setInterval(() => {
      if (localGame.current) {
        tick(localGame.current, localKeys.current, 1 / 40);
        setState(structuredClone(localGame.current));
      }
    }, 25);
    return () => {
      gone = true;
      clearTimeout(retry);
      clearInterval(timer);
      sock.current?.close();
      voiceClient?.stop();
    };
  }, [send]);
  function start() {
    unlock();
    vc.current?.unlock();
    setNotice("");
    if (!__SOLO_ONLY__ && sock.current?.readyState === WebSocket.OPEN) {
      send({ type: "create", hero, level: startLevel });
      return;
    }
    const g = newGame(startLevel);
    addPlayer(g, "local", hero);
    localGame.current = g;
    localKeys.current = new Map();
    setState(structuredClone(g));
    setMe("local");
    setLocal(true);
    setPanel(null);
    playing.current = true;
    tone("start");
    window.scrollTo(0, 0);
  }
  function leave() {
    vc.current?.stop();
    if (localGame.current) localGame.current = null;
    else send({ type: "leave" });
    playing.current = false;
    setState(null);
    setMe("");
    setLocal(false);
    setPanel(null);
    setNotice("");
  }
  const open = (name) => {
    unlock();
    vc.current?.unlock();
    setNotice("");
    setPanel(name);
  };
  const map = (stage) => {
    setMapStage(stage);
    open("map");
  };
  const headerNav = (target) => {
    if (state && state.phase === "playing") send({ type: "pause" });
    target === "map" ? map(state?.level || 0) : open(target);
  };
  return (
    <>
      <header>
        <div className="header-inner">
          <button
            className="brand"
            aria-label="Лехи на районе или полная трембита, главное меню"
            onClick={() => {
              if (state) {
                if (state.phase === "playing") send({ type: "pause" });
              } else setPanel(null);
            }}
          >
            <img src="./assets/pick.svg" alt="" />
            <span className="title-lekhi">ЛЕХИ</span> <i>/</i> НА РАЙОНЕ
          </button>
          <nav>
            <button
              className={panel === "map" ? "current" : ""}
              onClick={() => headerNav("map")}
            >
              Карта района
            </button>
            <button
              className={panel === "guide" ? "current" : ""}
              onClick={() => headerNav("guide")}
            >
              Управление
            </button>
          </nav>
          <div className="header-right">
            <button
              className="mobile-nav"
              onClick={() => headerNav("map")}
              aria-label="Карта района"
              title="Карта района"
            >
              <Icon name="map" size={18} />
            </button>
            <button
              className="mobile-nav"
              onClick={() => headerNav("guide")}
              aria-label="Управление"
              title="Управление"
            >
              <Icon name="key" size={18} />
              <span>Управление</span>
            </button>
            {!__SOLO_ONLY__ && (
              <span className="connect">
                <i className={net === "online" ? "" : "off"} />
                {net === "online"
                  ? "Сервер онлайн"
                  : net === "offline"
                    ? "Локальный режим"
                    : "Подключение"}
              </span>
            )}
            <button
              className="icon-btn"
              aria-pressed={music}
              aria-label={music ? "Выключить музыку" : "Включить музыку"}
              title={music ? "Выключить музыку" : "Включить музыку"}
              onClick={() => {
                unlock();
                setMusic(!music);
              }}
            >
              <Icon name={music ? "music" : "musicOff"} />
            </button>
            <button
              className="icon-btn"
              aria-pressed={sound}
              aria-label={
                sound
                  ? "Выключить звуковые эффекты"
                  : "Включить звуковые эффекты"
              }
              title={
                sound
                  ? "Выключить звуковые эффекты"
                  : "Включить звуковые эффекты"
              }
              onClick={() => {
                unlock();
                setSound(!sound);
              }}
            >
              <Icon name={sound ? "audio" : "mute"} />
            </button>
          </div>
        </div>
      </header>
      <main>
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button aria-label="Скрыть" onClick={() => setNotice("")}>
              ×
            </button>
          </div>
        )}
        {state ? (
          <>
            <Game
              state={state}
              me={me}
              send={send}
              leave={leave}
              voice={voice}
              voiceAction={() => vc.current.toggle()}
              listen={() => vc.current.play()}
              openMap={() => headerNav("map")}
              openConcert={() => open("concert")}
              offline={local}
            />
          </>
        ) : (
          <Landing
            concert={() => open("concert")}
            start={(i) => {
              setStartLevel(i);
              open("pick");
            }}
            duo={() => {
              setStartLevel(0);
              open("rooms");
            }}
            games={games.length}
          />
        )}
      </main>
      {panel && (
        <Modal
          close={() => setPanel(null)}
          wide={panel === "map" || panel === "concert"}
          title={
            {
              concert: "Концерт в актовом зале",
              map: "Карта района",
              guide: "Управление",
              pick: "Выбор гитариста",
              duopick: "Выбор гитариста",
              rooms: "Совместная игра",
            }[panel]
          }
        >
          {panel === "concert" ? (
            <Piano />
          ) : panel === "map" ? (
            <MapPanel initial={mapStage} state={state} />
          ) : panel === "guide" ? (
            <Guide />
          ) : panel === "rooms" ? (
            <>
              <span className="eyebrow">
                <Icon name="users" size={16} /> СОВМЕСТНАЯ ИГРА
              </span>
              <h2>Собери дуэт</h2>
              <p className="hint">
                Зайди в партию за свободного гитариста или начни свою. Микрофон
                включается в игре.
              </p>
              {games.length ? (
                <div className="rooms">
                  {games.map((g) => (
                    <div key={g.id}>
                      <div>
                        <b>{LEVELS[g.level].short}</b>
                        <small>
                          Свободен {HEROES[g.hero === "ch" ? "l" : "ch"].name} ·
                          1/2
                        </small>
                      </div>
                      <button
                        className="secondary"
                        onClick={() => send({ type: "join", room: g.id })}
                      >
                        Войти <Icon name="arrow" size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-room">
                  <Icon name="users" size={24} />
                  <span>
                    {net === "online"
                      ? "Открытых партий пока нет"
                      : "Сервер ещё не подключён"}
                  </span>
                </div>
              )}
              {notice && <p role="status">{notice}</p>}
              <button
                className="primary full"
                disabled={net !== "online"}
                onClick={() => setPanel("duopick")}
              >
                Создать партию <Icon name="arrow" size={16} />
              </button>
            </>
          ) : (
            <CharacterSelect
              hero={hero}
              level={startLevel}
              setHero={setHero}
              start={start}
              duo={panel === "duopick"}
            />
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
