# makefun-soccer-20261207

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/edygunawan1994-afk/makefun-soccer-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/edygunawan1994-afk/makefun-soccer-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Floodlight Final** — a complete, original 7-a-side soccer game that plays
offline in a desktop browser from its own static files. You are the blue
**Comets**, attacking the right-hand goal against the red **Rovers**, in a
floodlit night stadium with a bouncing crowd, advertising boards, striped
pitch, netted goals and a broadcast scoreboard with a ninety-minute clock.

![Cover](screenshots/1-cover.jpg)
![On the attack](screenshots/2-attack.jpg)
![Goal](screenshots/3-goal.jpg)
![Full time](screenshots/4-fulltime.jpg)

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network, no assets: every picture is drawn with canvas
shapes and every sound (boot thumps, whistles, post ping, crowd swell) is
synthesised with WebAudio.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move the highlighted Comet |
| Shift | Sprint (drains stamina) |
| Mouse | Aim passes and shots |
| Left-click / J / Space | Pass to the best-placed team-mate (or tackle without the ball) |
| Hold right-click / K, release | Charged shot at the mouse aim |
| E / L | Sliding tackle |
| Q / Tab | Switch to the Comet nearest the ball |
| P / Esc | Pause |
| M | Mute |
| R | Restart match |
| Enter | Kick off / rematch |

## The match

- 7-a-side: keeper, two defenders, two midfielders, two forwards per team,
  each in their own kit with shirt numbers, running legs and shadows.
- Team-mate AI holds formation shape, shifts with the ball and makes runs;
  opponents press the carrier, cut passing lanes, dribble, pass under
  pressure and shoot in range. Keepers track the ball, step out, dive at
  shots, parry or catch, then punt upfield.
- Real match flow: kick-offs after goals, throw-ins, corners and goal kicks
  when the ball leaves the pitch, posts that bounce the ball back into play,
  confetti celebrations, and a full-time result screen with shots, on-target,
  passes and possession.
- Menu with three difficulties (Rookie / Pro / Legend) and 2, 4 or 6 minute
  matches standing for ninety minutes on the clock; pause and restart any time.

## Layout

- `game/index.html` plus `game/src/` (`main.js`, `simulation.js`, `render.js`,
  `input.js`, `audio.js`, `shots.js`) — the whole game, ES modules, no library.
- `screenshots/` — four real renders of the game (`?shot=cover|attack|goal|fulltime`),
  listed in `shots.json`; `screenshots-data/*.b64` are base64 copies so the
  images survive a text-only push byte for byte.
- `main.ts` — the make.fun hand-in: copies `game/`, restores the screenshots
  from base64 into the output, and writes `dossier.json` with
  `vendor/makefun-game.ts` (copied unchanged from the competition kit).
  Run it with `MAKEFUN_OUTPUT_DIR=out node main.ts`.
- `serve.ts` — a tiny static server for local play.

## License

MIT — see [LICENSE](LICENSE).
