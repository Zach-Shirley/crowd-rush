# Crowd Rush.io

A browser .io game about growing a crowd. You are one person running through a city: bump into wanderers to recruit them, and they flock behind you. Where two crowds touch, the bigger one wins people over at the edge, so clashes are a tug of war. Bot crowds hunt and flee. Biggest crowd when the 2:30 clock runs out wins.

**Play:** https://zach-shirley.github.io/crowd-rush/

- **Chant:** for 3 s your crowd counts 1.5× in tugs (10 s cooldown) and you walk slower. A smaller crowd that chants at the right moment can flip a clash.
- **Special people:** twelve in every round, three of each kind, glowing in the street and marked on the small map. A Cheerleader brings Chant back almost twice as fast, a Skater makes the whole crowd run faster, a Bouncer halves how fast bigger crowds win your people over, and a Busker draws nearby wanderers to you. The power lasts while they are in your crowd; rivals can win them over in a clash. The first one starts a short run from you, with an arrow. Holding all four kinds at once starts a **parade**: for 10 seconds everyone near runs to you and nobody can be won from you, then the four go home and the hunt starts again. Rivals can parade too, for 6 seconds.
- **Plazas:** four dashed squares. Hold one with the most people and it sends you a free follower every second.
- **Big crowds are hard to hold:** past 350, stragglers at the back drift away, and once a crowd passes 180 some of the people it wins over wander off. That keeps rounds from running away.
- **Absorb:** a leader whose crowd is tiny next to a rival's gets swallowed, crowd and all.
- Three maps: **City** (streets, buildings, four plazas), **Riverside** (the city split by a river that only three bridges cross; bots route over the bridges) and **Festival** (an open fairground of stalls, four tents and a Main Stage that pays double). The open fair is easier to farm, so its bots are sharper and there are 5 more of them on Easy and Normal.
- **Teams mode:** four colour teams of equal size (yours takes your colour). Teammates never tug or absorb each other, bots pile into a teammate's clash when together they outnumber the rival, and plazas go to the team with the most people there. Most people in a team at the end wins. A team holding more than about a third of everyone in crowds starts losing its grip (converts scatter more and its crowds' edges drift off).
- **Isle map:** a round island town (lots past 1390 px from the centre are sea, with a sandy beach). About two thirds of the land, so 72% of the wanderers and people cap; bots keep their targets on land. In free-for-all a crowd past 20% of everyone loses grip (converts scatter, edges drift, and like in Curfew it struggles to absorb leaders and keeps less of a swallowed crowd), so no one can snowball the small island.
- **Curfew mode:** free-for-all where, after 25 s, the street lights go out from the edges and the lit circle shrinks (to 650 px radius by 2:20) towards one plaza chosen by the seed. Followers in the dark drift home (18% a second each), wanderers in the dark reappear in the light, dark plazas pay nothing, the final 20 s are LAST LIGHT (the lit plaza pays 4 a second and bots converge on it), bots aim for where the light will be in 5 s, and a crowd holding more than 15% of everyone in crowds starts losing its grip (converts scatter, wanderers turn it down, it keeps less of crowds it absorbs and struggles to absorb leaders at all) so the last lit square does not go to one giant.
- **Daily:** one seeded round per local day (same city and rivals for everyone), rotating City/Festival/Riverside/Isle and free-for-all/Teams on Normal (Riverside joins from 2026-12-18, Isle from 2026-12-19). Meet the goal (top 3, or your team 1st) on days in a row for a streak; retries are unlimited.
- Tap the leaderboard to fold it down to the leader and you (remembered).
- Easy / Normal / Hard: 20 / 28 / 36 bots on City (Teams rounds to equal teams). 28 awards unlock crowd colours (including an animated Rainbow), hats and trails.
- Bots only. No server, no accounts. Saves live in localStorage under `crowd-rush.save`.

Controls: drag anywhere (touch), mouse or WASD (desktop), Space to chant, P/Esc to pause, M to mute.

Plain HTML, CSS and ES modules, with no build step. `node scripts/sim.mjs [easy|normal|hard] [seeds]` runs headless bot rounds for balance and timing. `node scripts/specials.mjs` checks the special people. `node scripts/balance.mjs <diffs> <seeds> <gather|hunter> <city|festival|river|isle> [ffa|teams|curfew]` plays a scripted player (a greedy gatherer, or a hunter that chases beatable crowds, takes plazas and chants) against the bots.

All rights reserved; source is public to read.
