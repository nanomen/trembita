import React from "react";
const paths = {
  play: "M7 4l13 8-13 8z",
  users:
    "M15 19v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m15 0v-2a4 4 0 0 0-3-4M13 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm3-3a3 3 0 0 1 0 6",
  map: "M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15",
  music:
    "M9 17V6l11-3v12M9 9l11-3M9 17a3 2 0 1 1-6 0 3 2 0 0 1 6 0zm11-2a3 2 0 1 1-6 0 3 2 0 0 1 6 0z",
  musicOff: "M3 3l18 18M9 11v6a3 2 0 1 1-3-2m7-10 7-2v10m-5-6 5-1",
  audio: "M3 9h4l5-4v14l-5-4H3zm12-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3zm13 1l5 5m0-5l-5 5",
  pin: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  down: "M12 3v17m-6-6 6 6 6-6",
  close: "M5 5l14 14M19 5 5 19",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
  key: "M3 6h18v12H3zm3 4h1m3 0h1m3 0h1m3 0h1m-12 4h9",
  mic: "M9 11V6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zm-3-1v1a6 6 0 0 0 12 0v-1m-6 7v4m-3 0h6",
  micOff:
    "M3 3l18 18m-6-10V6a3 3 0 0 0-5-2m-1 6v1a3 3 0 0 0 5 2m-8-3v1a6 6 0 0 0 10 5m-4 1v4m-3 0h6",
  pause: "M8 4v16m8-16v16",
  bolt: "M14 2 4 14h7l-1 8 10-13h-7z",
  info: "M12 10v7m0-10h.01m9 5a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
  external: "M13 4h7v7m0-7L10 14m-1-9H4v15h15v-5",
  guitar:
    "M14 10l6-6 2 2-7 7c2 5-2 8-6 8a6 6 0 0 1-6-6c0-4 3-5 5-5 1-4 5-4 6 0zm-6 5h2",
  flag: "M5 21V4h7l2 2h6v9h-7l-2-2H5",
};
export default function Icon({ name, size = 18 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
