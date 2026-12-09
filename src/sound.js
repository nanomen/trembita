let audio = null,
  enabled = true;
export function enable(v) {
  enabled = v;
}
let resuming;
export function unlock() {
  try {
    if (!audio || audio.state === "closed") audio = new AudioContext();
    if (audio.state !== "running" && !resuming)
      resuming = audio
        .resume()
        .catch(() => {})
        .finally(() => {
          resuming = null;
        });
    return resuming;
  } catch {}
}
let scoreBuffer,
  song,
  wanted = false,
  offset = 0;
export async function playMusic() {
  wanted = true;
  if (!audio || song) return;
  try {
    scoreBuffer ??= fetch("./assets/district-riff.mp3")
      .then((r) => {
        if (!r.ok) throw Error("Soundtrack " + r.status);
        return r.arrayBuffer();
      })
      .then((bytes) => audio.decodeAudioData(bytes))
      .catch((err) => {
        scoreBuffer = null;
        throw err;
      });
    const buffer = await scoreBuffer;
    if (!wanted || song) return;
    const source = audio.createBufferSource(),
      gain = audio.createGain();
    const now = audio.currentTime;
    source.buffer = buffer;
    source.loop = true;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.17, now + 0.03);
    source.connect(gain).connect(audio.destination);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start(now, offset);
    song = { source, gain, start: now - offset };
  } catch {}
}
export function pauseMusic(reset = false) {
  wanted = false;
  if (song) {
    const { source, gain, start } = song,
      now = audio.currentTime;
    offset = (now - start) % source.buffer.duration;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, 0.007);
    source.stop(now + 0.03);
    song = null;
  }
  if (reset) offset = 0;
}
export function tone(kind) {
  if (!enabled || !audio || document.hidden) return;
  if (audio.state !== "running") {
    const when = performance.now();
    unlock()?.then(() => {
      if (audio.state === "running" && performance.now() - when < 180)
        tone(kind);
    });
    return;
  }
  const settings = {
    acoustic: [220, 0.24, "triangle"],
    electric: [147, 0.16, "sawtooth"],
    "super-ch": [130.8, 0.48, "triangle"],
    "super-l": [82.4, 0.4, "sawtooth"],
    plug: [440, 0.07, "sine"],
    "charge-box": [659.25, 0.21, "triangle"],
    vinyl: [440, 0.1, "sine"],
    heal: [523.25, 0.26, "triangle"],
    spit: [680, 0.09, "sine"],
    bark: [142, 0.12, "sawtooth"],
    rally: [247, 0.16, "square"],
    splash: [100, 0.19, "triangle"],
    wave: [165, 0.16, "sawtooth"],
    impact: [92, 0.08, "square"],
    foe: [117, 0.11, "triangle"],
    crash: [86, 0.24, "sawtooth"],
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
      f[0] * ratio * (kind === "hurt" || kind === "crash" ? 0.58 : 0.96),
      t + f[1],
    );
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(
      kind.startsWith("super") ? 0.022 : 0.04,
      t + 0.009,
    );
    env.gain.exponentialRampToValueAtTime(0.0001, t + f[1]);
    osc.connect(env).connect(audio.destination);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
    osc.start(t);
    osc.stop(t + f[1] + 0.01);
  }
}

export function pianoNote(midi) {
  if (!enabled || !audio || document.hidden) return;
  const t = audio.currentTime,
    frequency = 440 * 2 ** ((midi - 69) / 12);
  for (const [factor, volume, decay] of [
    [1, 0.19, 0.47],
    [2, 0.07, 0.24],
    [3, 0.025, 0.13],
  ]) {
    const osc = audio.createOscillator(),
      g = audio.createGain();
    osc.frequency.value = frequency * factor;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(g).connect(audio.destination);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
    osc.start(t);
    osc.stop(t + decay + 0.01);
  }
}
