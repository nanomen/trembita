// Quarter-note positions include the upbeat. The three short notes in the
// refrain share a key, so a mouse never has to cross the keyboard at that speed.
export const beatSeconds = 60 / 140;
export const leadIn = 1.7,
  hitWindow = 0.16;
export const pianoKeys = [
  { midi: 64, key: "A", ru: "Ф", label: "Ми", column: 0 },
  { midi: 65, key: "S", ru: "Ы", label: "Фа", column: 1 },
  { midi: 67, key: "D", ru: "В", label: "Соль", column: 2 },
  { midi: 69, key: "F", ru: "А", label: "Ля", column: 3 },
  { midi: 71, key: "G", ru: "П", label: "Си", column: 4 },
  { midi: 72, key: "H", ru: "Р", label: "До", column: 5 },
  { midi: 66, key: "E", ru: "У", label: "Фа♯", column: 1.5, black: true },
  { midi: 68, key: "R", ru: "К", label: "Соль♯", column: 2.5, black: true },
  { midi: 70, key: "T", ru: "Е", label: "Ля♯", column: 3.5, black: true },
];
const notes = [];
function phrase(start, pitches, offsets = pitches.map((_, i) => i)) {
  pitches.forEach((midi, i) =>
    notes.push({
      midi,
      beat: start + offsets[i],
      time: leadIn + (start + offsets[i]) * beatSeconds,
    }),
  );
}
phrase(0, [69, 64, 69, 64, 69, 68, 68]);
phrase(8, [68, 64, 68, 64, 68, 69, 69]);
phrase(16, [69, 64, 69, 64, 69, 68, 68]);
phrase(24, [68, 64, 68, 64, 68, 69]);
for (const start of [32, 48]) {
  phrase(start, [69]);
  phrase(start + 1, [71, 71, 71, 71, 71], [0, 1, 1.5, 2, 3]);
  phrase(start + 5, [72, 72, 72, 72, 72], [0, 1, 1.5, 2, 3]);
  phrase(start + 9, [72, 71, 69, 68, 69]);
  if (start === 32) phrase(start + 14, [69]);
}
export const score = notes;
export const concertLength = leadIn + 64 * beatSeconds;
export function judgeNote(midi, time, played) {
  let best = -1,
    error = Infinity;
  for (const [i, n] of score.entries()) {
    const distance = Math.abs(n.time - time);
    if (
      n.midi === midi &&
      !played.has(i) &&
      distance <= hitWindow &&
      distance < error
    ) {
      best = i;
      error = distance;
    }
  }
  return best;
}
