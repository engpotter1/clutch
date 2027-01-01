# CLUTCH

A sixty second booth game. Orbs close in on the core; tap when the closing ring meets the sweet spot. Perfect timing builds a combo up to x9, a breach costs a life, and three breaches end the run.

Built for the Cloud9 x JetBrains "Sky's The Limit" Hackathon 2026, Category 3 (Event Mini Game): something a fan can pick up at a booth, understand in five seconds, and play with one thumb while a queue forms behind them.

## Play

Open `index.html`, or the live build: https://engpotter1.github.io/clutch/

- Tap or click anywhere when an orb's ring reaches the dashed sweet-spot ring around the core.
- Space or Enter does the same thing on a keyboard.
- Perfect (tight window): 100 x combo, combo steps up to x9.
- Good (wider window): 40 x combo, combo holds.
- A tap with nothing in the window breaks the combo, not a life.
- A breach costs a life. Three breaches and the core goes down.
- Sixty seconds, then the score is final. The best score of the session is kept in local storage, so the booth record survives a refresh.

## Design notes

- **Readable in one second.** One object to watch, one ring to time, one number that matters. No tutorial, no menu: the title card says what to do and the Play button starts it.
- **Difficulty ramps, not spikes.** Spawn rate goes from 1.15s to about 0.53s and orb speed from 150 to 340 px/s across the run, so the last fifteen seconds feel different from the first.
- **Two orb types.** The heavy orb is slower, worth a bonus, and visually distinct, so a crowd can tell a good run from a lucky one.
- **No assets, no network.** Every visual is drawn on a canvas, every sound is synthesised with WebAudio. It loads instantly on booth hardware and works offline.
- **Touch first.** Pointer events, `touch-action: manipulation`, no scroll, no zoom, no double-tap zoom.

## Static analysis

JetBrains Qodana (`qodana-js`) ran over this repository: three findings on the first run, fixed, clean on the second. The before and after reports, and the exact fix, are in `TOOLING.md`.

## Files

- `index.html` - the whole surface: HUD, title card, result card
- `game.js` - loop, orb physics, timing judgement, combo scoring, particles, synth audio
- `style.css` - layout and type

MIT licensed.
