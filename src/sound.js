let audio = null,
  enabled = true;
export function enable(v) {
  enabled = v;
}
export function unlock() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {}
}
export function tone(kind) {
  if (!enabled || !audio || audio.state !== "running") return;
  const settings = {
    acoustic: [220, 0.24, "triangle"],
    electric: [147, 0.16, "sawtooth"],
    "super-ch": [130.8, 0.48, "triangle"],
    "super-l": [82.4, 0.4, "sawtooth"],
    plug: [440, 0.07, "sine"],
    "charge-box": [659.25, 0.21, "triangle"],
    vinyl: [440, 0.1, "sine"],
    splash: [100, 0.19, "triangle"],
    wave: [165, 0.16, "sawtooth"],
    hurt: [68, 0.1, "triangle"],
    break: [196, 0.14, "square"],
    dust: [222, 0.06, "triangle"],
    start: [293.7, 0.18, "triangle"],
    clear: [392, 0.3, "triangle"],
  };
  const f = settings[kind];
  if (!f) return;
  for (const ratio of kind.startsWith("super") ||
  kind === "clear" ||
  kind === "acoustic"
    ? [1, 1.5, 2]
    : [1]) {
    const osc = audio.createOscillator(),
      env = audio.createGain(),
      t = audio.currentTime;
    osc.type = f[2];
    osc.frequency.setValueAtTime(f[0] * ratio, t);
    osc.frequency.exponentialRampToValueAtTime(
      f[0] * ratio * (kind === "hurt" ? 0.58 : 0.96),
      t + f[1],
    );
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(
      kind.startsWith("super") ? 0.022 : 0.04,
      t + 0.009,
    );
    env.gain.exponentialRampToValueAtTime(0.0001, t + f[1]);
    osc.connect(env).connect(audio.destination);
    osc.start(t);
    osc.stop(t + f[1] + 0.01);
  }
}
