# Crowd Rush.io

A browser .io game about growing a crowd. You are one person running through a city: bump into wanderers to recruit them, and they flock behind you. Where two crowds touch, the bigger one wins people over at the edge, so clashes are a tug of war. Bot crowds hunt and flee. Biggest crowd when the 2:30 clock runs out wins.

**Play:** https://zach-shirley.github.io/crowd-rush/

- **Chant:** for 3 s your crowd counts 1.5× in tugs (10 s cooldown) and you walk slower. A smaller crowd that chants at the right moment can flip a clash.
- **Plazas:** four dashed squares. Hold one with the most people and it sends you a free follower every second.
- **Big crowds are hard to hold:** past 350, stragglers at the back drift away, and once a crowd passes 180 some of the people it wins over wander off. That keeps rounds from running away.
- **Absorb:** a leader whose crowd is tiny next to a rival's gets swallowed, crowd and all.
- Two maps: **City** (streets, buildings, four plazas) and **Festival** (an open fairground of stalls, four tents and a Main Stage that pays double). The open fair is easier to farm, so its bots are sharper and there are 5 more of them on Easy and Normal.
- Easy / Normal / Hard: 20 / 28 / 36 bots on City. 17 awards unlock crowd colours, hats and trails.
- Bots only. No server, no accounts. Saves live in localStorage under `crowd-rush.save`.

Controls: drag anywhere (touch), mouse or WASD (desktop), Space to chant, P/Esc to pause, M to mute.

Plain HTML, CSS and ES modules, with no build step. `node scripts/sim.mjs [easy|normal|hard] [seeds]` runs headless bot rounds for balance and timing. `node scripts/balance.mjs <diffs> <seeds> <gather|hunter> <city|festival>` plays a scripted player (a greedy gatherer, or a hunter that chases beatable crowds, takes plazas and chants) against the bots.

All rights reserved; source is public to read.
