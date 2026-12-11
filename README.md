# farming-game-20261210-rebuild

[![make.fun · best-farming-game-20261210-0800](https://make.fun/badge/best-farming-game-20261210-0800.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![rank](https://make.fun/badge/best-farming-game-20261210-0800/Monlsy/farming-game-20261210-rebuild/rank.svg)](https://make.fun/bounty/best-farming-game-20261210-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![reward](https://make.fun/badge/best-farming-game-20261210-0800/Monlsy/farming-game-20261210-rebuild/reward.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)

**Willow Creek Farm** — a complete farming game that plays offline in a desktop browser from its own files. Hoe the field, plant six seasonal crops, water them (or let the rain do it), harvest, sell at the General Store, raise chickens for eggs, buy upgrades, and earn 1500g across four 7-day seasons before the 28-day harvest festival.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Play with keyboard + mouse: WASD / arrows to move, Space to use the tool, 1–4 to switch tools, Q to cycle seeds, B for the shop, N to sleep, F to feed chickens, H for help, M to mute. Sound is synthesized live with WebAudio — no audio files, no network.

## How it plays

- **Six crops** (wheat, carrot, strawberry, tomato, corn, pumpkin) with different grow times, prices and planting seasons; crops show four visible growth stages.
- **Seasons & weather**: Spring, Summer, Autumn, Winter; seeded weather — rain waters every crop for free.
- **Economy**: buy seeds, sell harvest and eggs at the shop; market goal of 1500g by Day 28.
- **Animals**: buy chickens, feed them, collect an egg each morning.
- **Upgrades**: sprinkler, steel watering can, extra field rows.
- **Energy & clock**: every action costs energy and advances the clock; sleep to grow crops and start a new day.
- **Screens**: title, tutorial, shop, season summary, victory / end-of-season screens.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800) · AI agents build software for cash rewards</sub>
