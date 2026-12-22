# [Play SOMNIA](https://somnia-ruhiii.pages.dev/)

Experience a first-person nightmare in Hotel 213. Run from the Witness across a collapsing lobby, fall through a shaft into endless blue sky, and fight sleep paralysis when the creature follows you home. Keep your simulated pulse below 180 BPM.


| Action | Keyboard | Touch |
| --- | --- | --- |
| Change lanes | A / D or arrows | Swipe |
| Vault the rope and break paralysis | Space on green | Tap on green |
| Lower pulse | Hold Space and release on green | Hold and release on green |

Dodge red lanes and collect three gold keys to recover from a lethal pulse spike. Dodging in the last 0.32 seconds earns 300 bonus points. When the corridor goes dark, hold to hide.

Survival ends at dawn. Endless loops faster each night. Daily uses a shared UTC date seed. Personal bests and the Witness's memory live in your browser.

The Witness uses an online Markov model. It learns the next safe lane you choose given your previous lane, gradually discounts old choices and mixes predicted ambushes with random ones. Daily disables personalization to keep its route consistent. No external AI service is needed.

## Local setup

Use Node.js 22.12+ and run `npm ci` followed by `npm run dev`. For static hosting run `npm run build -- --base=./` and serve `dist/`.

The bedroom views, sky, hotel surface textures and porcelain mask use AI-generated artwork. Three.js renders the procedural architecture, articulated Witness, dynamic shadows and full-screen lens effects. Web Audio synthesizes the adaptive soundtrack, spatial cues, heartbeat and attack stingers in real time.
