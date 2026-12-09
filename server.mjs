import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, extname, sep } from "node:path";
import { randomUUID } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import {
  HEROES,
  addPlayer,
  blank,
  queueInput,
  newGame,
  resetLevel,
  LEVELS,
  tick,
} from "./src/world.js";
const root = fileURLToPath(new URL("./dist/", import.meta.url));
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
};
const server = createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405).end();
    return;
  }
  try {
    const path = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    const file = resolve(root, "." + (path === "/" ? "/index.html" : path));
    if (!file.startsWith(resolve(root) + sep) || !(await stat(file)).isFile())
      throw new Error("missing");
    res.writeHead(200, {
      "Content-Type": mime[extname(file)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(req.method === "HEAD" ? undefined : await readFile(file));
  } catch {
    res.writeHead(404).end("Not found");
  }
});
const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 16384 });
const rooms = new Map();
const iceServers = process.env.ICE_SERVERS
  ? JSON.parse(process.env.ICE_SERVERS)
  : [{ urls: "stun:stun.l.google.com:19302" }];
const send = (c, msg) => {
  if (c.readyState === WebSocket.OPEN && c.bufferedAmount < 80000)
    c.send(JSON.stringify(msg));
};
const joinable = (r) =>
  r.s.players.length === 1 &&
  ["playing", "paused", "clear"].includes(r.s.phase);
function lobby() {
  const games = [...rooms.values()]
    .filter(joinable)
    .map((r) => ({ id: r.id, hero: r.s.players[0].hero, level: r.s.level }));
  for (const c of wss.clients) if (!c.room) send(c, { type: "lobby", games });
}
function cast(r) {
  for (const c of r.clients) send(c, { type: "state", state: r.s });
}
function join(c, r, hero) {
  c.room = r;
  r.clients.add(c);
  addPlayer(r.s, c.id, hero);
  r.inputs.set(c.id, blank());
  send(c, { type: "joined", id: c.id, room: r.id, hero });
  cast(r);
  lobby();
  if (r.clients.size === 2)
    [...r.clients].forEach((peer, i) =>
      send(peer, { type: "voice-peer", initiator: i === 0, iceServers }),
    );
}
function leave(c) {
  const r = c.room;
  if (!r) return;
  c.room = null;
  r.clients.delete(c);
  r.inputs.delete(c.id);
  r.s.players = r.s.players.filter((p) => p.id !== c.id);
  if (!r.clients.size) rooms.delete(r.id);
  else {
    for (const peer of r.clients) send(peer, { type: "voice-left" });
    cast(r);
  }
  lobby();
}
wss.on("connection", (c) => {
  c.id = randomUUID();
  c.alive = true;
  c.on("pong", () => {
    c.alive = true;
  });
  lobby();
  c.on("error", () => c.terminate());
  c.on("message", (buf, binary) => {
    if (binary) {
      if (buf.length !== 1280 || c.room?.clients.size !== 2) return;
      const now = Date.now();
      if (!c.audioWindow || now - c.audioWindow >= 1000) {
        c.audioWindow = now;
        c.audioFrames = 0;
      }
      if (++c.audioFrames > 32) return;
      for (const peer of c.room.clients)
        if (
          peer !== c &&
          peer.readyState === WebSocket.OPEN &&
          peer.bufferedAmount < 24000
        )
          peer.send(buf, { binary: true });
      return;
    }
    let m;
    try {
      m = JSON.parse(buf);
    } catch {
      return;
    }
    if (!m || typeof m !== "object") return;
    if (m.type === "create" && !c.room && Object.hasOwn(HEROES, m.hero)) {
      const r = {
        id: randomUUID(),
        s: newGame(Number.isInteger(m.level) && LEVELS[m.level] ? m.level : 0),
        clients: new Set(),
        inputs: new Map(),
      };
      rooms.set(r.id, r);
      join(c, r, m.hero);
      return;
    }
    if (m.type === "join" && !c.room) {
      const r = rooms.get(m.room);
      if (!r || !joinable(r)) {
        send(c, {
          type: "notice",
          text: "В этой партии уже занято второе место. Выбери другую или начни свою.",
        });
        lobby();
        return;
      }
      join(c, r, r.s.players[0].hero === "ch" ? "l" : "ch");
      return;
    }
    const r = c.room;
    if (!r) return;
    if (m.type === "voice" && (m.sdp || m.candidate)) {
      for (const peer of r.clients)
        if (peer !== c)
          send(peer, { type: "voice", sdp: m.sdp, candidate: m.candidate });
      return;
    }
    if (m.type === "leave") {
      leave(c);
      return;
    }
    if (m.type === "input" && m.keys && typeof m.keys === "object") {
      const k = blank();
      for (const name in k) k[name] = m.keys[name] === true;
      queueInput(r.inputs, c.id, k);
      return;
    }
    if (m.type === "pause" && r.s.phase === "playing") r.s.phase = "paused";
    if (m.type === "resume" && r.s.phase === "paused") r.s.phase = "playing";
    if (m.type === "next" && r.s.phase === "clear")
      r.s = resetLevel(r.s, r.s.level + 1);
    if (m.type === "retry" && r.s.phase === "lost")
      r.s = resetLevel(r.s, r.s.level);
    if (["pause", "resume", "next", "retry"].includes(m.type)) {
      for (const id of r.inputs.keys()) r.inputs.set(id, blank());
      cast(r);
      lobby();
    }
  });
  c.on("close", () => leave(c));
});
let frame = 0;
setInterval(() => {
  for (const r of rooms.values()) {
    const phase = r.s.phase;
    tick(r.s, r.inputs, 1 / 40);
    if (phase !== r.s.phase) {
      cast(r);
      lobby();
    } else if (frame % 2 === 0 && r.s.phase === "playing") cast(r);
  }
  frame++;
}, 25);
setInterval(() => {
  for (const c of wss.clients) {
    if (!c.alive) c.terminate();
    else {
      c.alive = false;
      c.ping();
    }
  }
}, 25000).unref();
server.listen(Number(process.env.PORT) || 3000, "0.0.0.0", () =>
  console.log("Лехи на районе — порт " + server.address().port),
);
