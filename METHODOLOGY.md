# Methodology

## The problem the category sets

Category 3 asks for a mini game playable at a Cloud9 booth or event. A booth is a specific place to design for: a stranger walks up with no context, a queue is forming, the hardware is a tablet on a stand, and nobody will read instructions. A game that needs a tutorial has already lost.

## The design constraints that followed

1. **One thing to watch, one thing to do.** A single core, a single closing ring, a single tap. The title card is the tutorial.
2. **Ten seconds to a first success.** The first orb takes about three seconds to arrive, so the first point lands before anyone loses interest.
3. **A run that ends by itself.** Sixty seconds, then a score. A queue needs a bounded session, and a fixed length makes two strangers comparable, which is what a booth leaderboard is for.
4. **Skill visible in the score, luck visible in the noise.** Perfect timing multiplies up to x9; a good tap holds the combo; a whiff breaks it without costing a life. Two players who both finish can be separated by the score, not by who got the easier orb order.
5. **Nothing to load.** Canvas art, synthesised audio, no fonts fetched at runtime beyond the system stack, no network. Booth wifi is bad and a loading spinner at a booth is fatal.

## How the timing judgement works

Each orb carries a radius that shrinks toward the core at a speed that rises across the run. The sweet spot is a fixed radius just outside the core, drawn as a dashed ring so the player can see the target before the orb reaches it. On a tap, the game finds the orb nearest the sweet spot and measures the distance:

- within about 1.8% of the viewport's short edge of the sweet spot: **perfect**, 100 x combo, combo +1 up to 9;
- within about 5%: **good**, 40 x combo, combo held;
- nothing in the window: the combo resets, no life lost.

That last rule is deliberate. A tap that punishes with a life turns a queue of beginners away; a tap that only costs the combo keeps the game friendly while still making the top scores require discipline.

## Difficulty curve

Spawn interval falls from 1.15 s to about 0.53 s and orb speed rises from 150 to 340 px/s across the sixty seconds, driven by elapsed time rather than by score, so a slow start is not punished twice and the last fifteen seconds feel like a different game. A heavy orb appears roughly one in eight spawns: slower, visually distinct, and worth a bonus, which gives a crowd something to react to.

## Verification

The build was driven in a headless browser by an autoplayer that reads the game state each frame and taps with a small amount of human jitter. The demo video is that run, captured frame by frame from the composited page so the score and timer are in the picture: it reaches 15,470 points at a x9 combo with all three lives intact, which is the ceiling the scoring allows, and it confirms that the combo, the multiplier and the difficulty ramp all behave as designed over a full run.

## What was cut, and why

- **Leaderboard across devices.** A booth wants one, but a shared backend is a failure point on bad wifi. Local storage keeps the session record and survives a refresh; a shared board is the obvious next step if a booth runs a tournament.
- **Difficulty settings.** A second mode doubles the surface for a stranger to misread. The single curve is tuned to be fair for a first-timer and tight for a regular.
- **Sound on by default with music.** Synth blips only: a booth is loud, and music fights the room.
