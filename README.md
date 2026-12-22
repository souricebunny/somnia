# SOMNIA

A first-person nightmare game built with Three.js and Web Audio. Dodge falling hazards, outrun the Witness and break free of sleep paralysis before your simulated pulse reaches 180 BPM.

[Play in the browser](https://souricebunny.github.io/somnia/)

| Action | Keyboard | Touch |
| --- | --- | --- |
| Change lanes | A / D or arrows | Swipe |
| Clear barriers and break paralysis | Space on green | Tap on green |
| Lower pulse | Hold Space and release on green | Hold and release on green |

Survival ends at dawn. Endless loops faster each night. Daily uses a shared UTC date seed. Personal bests and the Witness's memory live in your browser.

The Witness uses an online Markov model. It learns the next safe lane you choose given your previous lane, gradually discounts old choices and mixes predicted ambushes with random ones. Daily disables personalization to keep its route consistent. No external AI service is needed.

## Local setup

Use Node.js 22.12+ and run `npm ci` followed by `npm run dev`. For static hosting run `npm run build -- --base=./` and serve `dist/`.

The bedroom uses an AI-generated backdrop with Three.js rain, camera motion and foreground geometry. The city, corridor, obstacles, humanoid and audio are procedural.
