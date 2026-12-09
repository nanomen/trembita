"""Render the original 24-bar chip tune used in the game (NumPy and FFmpeg)."""
from pathlib import Path
import math
import subprocess

import numpy as np

RATE = 32_000
STEP = 60 / 128 / 4
# Each group is one beat. A tilde holds the previous note; a dot is a rest.
HOOK = [
    ("E2", "Em", "B4 ~ . E5 | G5 ~ E5 . | . B4 D5 ~ | E5 ~ . G4"),
    ("G2", "G",  "B4 ~ D5 . | . A4 G4 ~ | D5 ~ B4 . | A4 G4 . ."),
    ("A2", "A",  ". E5 ~ . | C#5 ~ A4 . | G4 A4 C#5 ~ | E5 . . C#5"),
    ("B1", "B",  "D#5 ~ . B4 | F#4 ~ A4 . | B4 ~ . . | . F#4 A4 D#5"),
    ("E2", "Em", "E5 ~ . B4 | G5 ~ E5 . | . D5 B4 ~ | G4 ~ . B4"),
    ("G2", "G",  "D5 ~ . G5 | F#5 D5 . B4 | A4 ~ G4 . | . . D4 G4"),
    ("A2", "A",  "A4 ~ C#5 . | E5 ~ . G5 | E5 C#5 ~ . | A4 . C#5 E5"),
    ("B1", "B",  "F#5 ~ D#5 . | B4 ~ A4 . | F#4 . D#4 . | B4 ~ . ."),
]
BRIDGE = [
    ("G2", "G",  "D5 ~ ~ . | . B4 D5 . | G5 ~ ~ ~ | . D5 B4 ."),
    ("F#2","D",  "A4 ~ ~ . | F#4 ~ A4 . | D5 ~ E5 ~ | F#5 ~ . ."),
    ("E2", "Em", "G5 ~ ~ E5 | . D5 B4 . | E5 ~ B4 ~ | G4 . B4 D5"),
    ("C2", "C",  "E5 ~ ~ . | G4 ~ A4 . | C5 ~ ~ B4 | G4 ~ . ."),
    ("A2", "Am", "A4 ~ ~ . | C5 E5 ~ . | G5 ~ ~ E5 | . C5 A4 ."),
    ("G2", "Em", "B4 ~ G4 . | E5 ~ . . | D5 E5 G5 ~ | B4 ~ . ."),
    ("F#2","F#dim","A4 ~ . C5 | E5 ~ C5 . | A4 C5 ~ . | F#4 ~ A4 ."),
    ("B1", "B",  "B4 ~ D#5 . | F#5 ~ A5 . | F#5 D#5 B4 ~ | . . . ."),
]
BREAK = [
    ("E2", "Em", ". . . . | . . . . | B4 . G4 . | E4 ~ . ."),
    ("E2", "Em", ". . . . | . . . . | E4 G4 A4 ~ | B4 ~ . ."),
    ("A2", "A",  ". . E4 . | A4 ~ . . | C#5 ~ A4 . | E4 ~ . ."),
    ("B1", "B",  "F#4 . . A4 | B4 ~ . . | D#5 . B4 . | F#4 A4 B4 D#5"),
]
SCORE = HOOK + BRIDGE + BREAK + HOOK[:3] + [
    ("B1", "B", "F#5 ~ D#5 . | B4 ~ . A4 | F#4 . D#4 . | B3 . . .")
]
CHORDS = {
    "Em": (52, 55, 59), "G": (55, 59, 62), "A": (52, 57, 61),
    "B": (51, 54, 59), "D": (54, 57, 62), "C": (52, 55, 60),
    "Am": (52, 57, 60), "F#dim": (54, 57, 60),
}
LENGTH = round(len(SCORE) * 16 * STEP * RATE)
mix = np.zeros((LENGTH, 2))
lead = np.zeros_like(mix)


def midi(name):
    return 12 * (int(name[-1]) + 1) + {"C": 0, "D": 2, "E": 4, "F": 5,
            "G": 7, "A": 9, "B": 11}[name[0]] + int("#" in name)


def time_grid(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def pulse(phase, frequency, duty):
    # Limited harmonics keep the bright pulse lead smooth at the top of its range.
    wave = np.zeros_like(phase)
    for n in range(1, min(26, int(7600 / frequency)) + 1):
        wave += math.sin(math.pi * n * duty) / n * np.cos(2 * math.pi * n * phase)
    return wave * 4 / math.pi


def place(bus, step, wave, volume, pan):
    swing = .009 if step % 2 else 0
    start = round((step * STEP + swing) * RATE) % LENGTH
    stereo = wave[:, None] * volume * np.array([math.sqrt(1-pan), math.sqrt(pan)])
    end = min(len(stereo), LENGTH - start)
    bus[start:start+end] += stereo[:end]
    if end < len(stereo):
        bus[:len(stereo)-end] += stereo[end:]


def note(bus, step, pitch, beats, voice, volume, pan):
    length = STEP * beats
    t = time_grid(length)
    hz = 440 * 2 ** ((pitch - 69) / 12)
    phase = hz * t
    if voice == "bass":
        wave = np.round(15 * (2 / math.pi) * np.arcsin(np.sin(2 * math.pi * phase))) / 15
        wave += .10 * np.sin(4 * math.pi * phase)
    else:
        duty = .25 if voice == "lead" else .5
        if voice == "lead":
            phase += .10 * np.minimum(1, t / .18) * np.sin(2 * math.pi * 5.2 * t)
        wave = pulse(phase, hz, duty)
    env = np.minimum(1, t/.005) * np.minimum(1, (length-t)/.022)
    env *= .60 + .40 * np.exp(-t / .052)
    place(bus, step, wave * env, volume, pan)


rng = np.random.default_rng(850)
def drum(step, sound, volume):
    duration = {"kick": .16, "snare": .14, "hat": .048, "open": .12}[sound]
    t = time_grid(duration)
    if sound == "kick":
        wave = np.sin(2 * math.pi * (48*t + 2.7*(1-np.exp(-t/.020)))) * np.exp(-t/.044)
    else:
        # Clocked one-bit noise and a short pitched body reproduce chip percussion.
        rate = 10400 if sound == "snare" else 14400
        bits = rng.choice([-1., 1.], int(duration*rate)+2)
        noise = bits[(t*rate).astype(int)]
        if sound == "snare":
            wave = (.70*noise + .38*np.sin(2*math.pi*167*t)) * np.exp(-t/.031)
        else:
            wave = np.diff(noise, prepend=0) * .55 * np.exp(-t/(duration*.25))
    env = np.minimum(1,t/.0015) * np.minimum(1,(duration-t)/.008)
    place(mix, step, wave*env, volume, .62 if sound in ("hat","open") else .50)


for bar, (root_name, chord_name, phrase) in enumerate(SCORE):
    base = 16 * bar
    breakdown = 16 <= bar < 20
    bridge = 8 <= bar < 16
    root = midi(root_name)
    pitches = CHORDS[chord_name]
    melody = phrase.replace("|", "").split()
    assert len(melody) == 16
    for k, token in enumerate(melody):
        if token in (".", "~"):
            continue
        hold = 1
        while k+hold < 16 and melody[k+hold] == "~":
            hold += 1
        note(lead, base+k, midi(token), hold-.10, "lead", .20, .45)
    bass = [(0,0,2.5),(3,12,.8),(6,7,1.4),(8,0,1.7),(11,12,.8),(14,7,1.5)]
    if bridge:
        bass = [(0,0,3),(4,7,1.6),(7,12,.8),(8,0,2.8),(12,7,1.7),(15,12,.75)]
    if breakdown:
        bass = [(0,0,3.5),(6,7,1.5),(8,12,2.5),(14,0,1.5)]
    for k, interval, span in bass:
        note(mix, base+k, root+interval, span, "bass", .41, .5)
    if not breakdown:
        for k in ([2, 5, 10, 13] if bridge else [2, 6, 10, 14]):
            if bridge:
                note(mix, base+k, pitches[(k+bar)%3]+12, .70, "pluck", .078, .68)
            else:
                for pitch in (pitches[0], pitches[2]):
                    note(mix, base+k, pitch, .58, "pluck", .059, .68)
    for k in ([0,10] if breakdown else [0,6,8] if bar%2==0 else [0,8,11]):
        drum(base+k, "kick", .51)
    for k in ([8] if breakdown else [4,12]):
        drum(base+k, "snare", .34)
    for k in range(0,16,4 if breakdown else 2):
        drum(base+k, "open" if k==14 and bar%2 else "hat", .095 if k%4 else .065)
    if bar%4==3:
        for k in ([13,15] if bar%8==3 else [10,13,14,15]):
            drum(base+k, "snare", .11 + (k-10)*.028)

# A quiet cross-channel slap wraps across the loop boundary, including on the first beat.
mix += lead + .16*np.roll(lead[:, ::-1], round(3*STEP*RATE), axis=0)
mix = np.tanh(mix*1.15)
pcm = (mix * (29490 / np.max(np.abs(mix)))).astype("<i2")
destination = Path(__file__).resolve().parents[1] / "assets" / "district-riff.mp3"
subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-f","s16le",
                "-ar",str(RATE),"-ac","2","-i","pipe:0","-c:a","libmp3lame",
                "-b:a","112k","-metadata","title=Рифф на районе",str(destination)],
               input=pcm.tobytes(),check=True)
