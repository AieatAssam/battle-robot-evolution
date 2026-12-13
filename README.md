# Relay · Battle Robot Evolution

[Open the lab](https://aieatassam.github.io/battle-robot-evolution/) · [Experiment data](experiments/league.jsonl) · [Developer handoff](handoff.md)

Can a circuit remember which way to turn when a rival leaves its field of view? Watch 32 or 64 robots roam a woodland reserve, trace their descendants and open a past encounter to inspect the signals that drove each wheel. Everything runs in your browser. No API keys or accounts required.

![The woodland reserve and genealogy explorer](experiments/woodland.png)

## Try an experiment

1. Choose **New run** and enter seed 19. Choose four or eight groups. Fix the physical traits and sensor choice to compare circuits on equivalent bodies, or leave them variable.
2. Tap a robot to filter the genealogy or select a crossing to replay it. Use Habitat to return. Observe gives each roaming phase time on screen. Maximum speed starts another round as soon as the worker pool finishes.
3. Pause, scrub the replay and select a gate in **Logic probe**. The trace compares sampled inputs, the selected gate and both wheel commands. The schematic and Verilog exports document the digital model.
4. Inspect the gene archive. A positive value estimates how much worse a defeated robot did when one of its traits was replaced with its rival's equivalent.
5. Save a JSON checkpoint before starting another run. Autosave is local to this browser.

Groups of eight evolve in parallel where workers are available. Winners survive, while a tournament among their offspring decides who takes each vacated slot. Siblings face the same three controllers on matched chassis, from both starting positions. New browser runs default to random wiring. Choose Reference circuit for founders derived from the original pursuit controller. Mutations change active pins, replace gates, duplicate small connected groups or insert a spare gate into a live wire. Motor response differences guide sibling nominations. Only survival determines a battle winner. Every fifth round, each group sends one newborn to a neighbouring group. It occupies the departing newborn’s nest. Surviving adults stay on their local ground. Rapier handles collisions and wheel impulses. Motors and batteries use simplified models.

## Woodland and genealogy

Each group has its own charging site and geographic range. Circuits steer a simplified differential drive for eight simulated seconds. The first close approaches form pairs, then remaining robots pair by closest path distance. This guarantees four encounters per group. A closest approach can be distant. Opening the replay shows whether paths crossed the proximity threshold. Scenery has no collider. Each range supplies 5.5–11.5 energy units at the start, capped by battery capacity. A simulated induction floor has roughly 2.4 m square tiles. Each tile can supply 0.8 units over a round, at 0.85 units/s shared among receivers with battery headroom. A receiver sits over one tile at a time. The centre pad is a separate source. Both deliver 85% to the battery. A pale dot marks a fresh tile, and a dark tile shows its remaining charge. No energy is awarded for distance or visiting a new tile. During roaming blocked wheels lose free-running speed and turning dissipates energy through contact friction. The encounter starts with the remaining charge and stored register bits. The Rapier world resets pose, motion, sensor filters and temperature. The next round begins a new recharge cycle.

Use **Max + background** to continue requesting rounds while the tab is hidden. Browsers can throttle or suspend tabs. **Front-runners and movement** reports the longest surviving robots and measured pivot counts after round one and every fourth round. The last 60 samples persist in checkpoints. These probes do not modify selection. See the [four-iteration study](experiments/selection.md) for movement, mechanical convergence and memory controls.

Each brood compares the original controller, a large behavioural change and a smaller change when available. A spare, disconnected gate may drift before the graft is applied. If the highest-ranked donor trait fails the survivor replay, up to two alternatives get a trial. All comparisons hold arrival energy fixed up to the substituted battery capacity. They estimate encounter effects only.

Each genealogy row represents a round. Connections distinguish survivors, offspring and donated traits. The latest 256 encounters retain their parent circuits, seeds, and outcomes in checkpoints, enough for 16 rounds at 32 robots or eight at 64. Replays run on demand. Opening one suspends new rounds. A round already in flight may finish.

The 16 gate slots now support 27 operations including a clocked consensus element that holds its previous state on disagreement and a JK flip-flop that toggles when both inputs are high. Both lower to NAND and D flip-flop networks. An optical or magnetic beacon gene trades three standard inputs for pad proximity, left and right. Optical pickups respond to a forward light, while magnetic pickup strength decays with distance and remaining reserve and is ambiguous front to back. The extra loads are illustrative. The exported indicator board still accepts manually supplied signals.

At revision 91e6668 run `node woodland.mjs` for the [12-round study](experiments/woodland.jsonl). Seed 29 ended with 14 distinct control signatures, 20 history-dependent controllers and zero above chance on directional recall. Run `npm run build` and `node throughput.mjs` for a five-round local Chrome timing check. One ten-core browser run averaged 921 ms over the last four rounds at maximum speed versus 2529 ms for revision 382b461. This measures end-to-end throughput with different workloads. It cannot isolate the effect of parallelism or establish greater intelligence.

## Inherited components

In **New run**, choose a transmission, running gear and capacitor or let each founder vary. The inventory counts living robots. All three choices mutate, transfer and compete for archive slots. The two drives share the selected transmission. Overdrive and reduction scale both the force constant and back EMF, with transmission losses accounted for in either direction. Omni wheels, tracks and soft tyres change rolling drag, traction and mass. The encounter model also changes lateral resistance. Roaming now computes acceleration at 30 Hz and retains 51 display samples over eight seconds. Its wheel motion is approximate and its range boundaries clamp positions.

PARITY3, AOI21 and OAI21 combine three inputs. D_ENABLE_CLEAR and T_CLEAR have synchronous clear priority. Inspect the raw and filtered sensor bits in a replay. The simulator integrates the sensor RC networks between samples, retaining voltage and Schmitt state. The bench reports nominal threshold times, NAND depth, peak data-pin fan-out and an illustrative propagation delay. The 15 ns per NAND assumption excludes register and wiring delays. Gate evaluation uses settled logic. No transistor, metastability or switching transient simulation is implied.

At revision 7102875 run `node component-study.mjs` for the [six-round study](experiments/components.jsonl). With seed 29 all nine choices remained represented. The number of connected D_ENABLE_CLEAR and T_CLEAR gates rose from nine to nineteen across 32 robots. None passed directional recall. A connected gate count alone cannot establish that memory helped.

## Survival rules

A circular wall holds the entire chassis inside the arena. There is no time limit. A battery reaching zero or structural failure ends a life. If both shut down together, two unrelated founders replace them. A surviving parent gets one offspring slot. Its sibling trials use separate simulation copies. Only trial wins count towards the primary selection criterion. Cost and control affect which replay is featured.

Steady contact causes no wear. New impacts above a compliance threshold dissipate energy based on relative normal speed and effective mass. Armour trades added mass for reduced hull loss. Hull damage reduces available torque. Each forward sensor covers 100 degrees with a ten-degree overlap and six-metre range. Detection follows geometry. No scripted electrical shocks or timed outages occur.

The two virtual drives share a resistive supply. Drive current depends on speed, commanded direction, charge and winding resistance. The simulated analogue current limiter adjusts duty per winding to a 0.76 A ceiling during powered drive. Backdriven current can exceed this with the supply disconnected. Rotor drag depends on motor size and shaft speed. Copper losses heat the windings. Thermal insulation adds mass and slows cooling. Replay readings show bus voltage, total current and estimated winding temperature. One charge unit represents 20 J. The [motor equations](https://ctms.engin.umich.edu/CTMS/index.php?example=MotorSpeed&section=SystemModeling) are simplified to a quasi-static model. Wheel slip, switching, sensing, battery chemistry, charging and structural wear remain approximations. The parameters have no hardware calibration.

## Evolving bodies

Length, width and corner bevel can mutate or pass from a defeated robot through the same replay-tested archive as circuit fragments. The body panel shows the two competitors and their actual offspring facing forward at one scale. Paint identifies the replay side. The eight vertices of each hull define its drawing, Rapier collision boundary and wall clearance. Width sets the distance between the drive tracks. Armour mass scales with panel area. Tread motion assumes rolling without slip, and the illustrated battery segments indicate capacity bands. This is a planar rigid body with approximate radial wall response and centre-speed wear, without separate suspension or a mechanical packing check.

At revision d0e867f run `node morphology.mjs` for the [six-round body study](experiments/morphology.jsonl). In seeds 29, 91 and 337, respectively, mean length fell from 106 to 95 cm, 100 to 90 cm and 101 to 89 cm. The final populations retained 18, 20 and 16 distinct footprints each. Among 21 matched offspring debuts with transferred geometry, one inherited width changed a non-win to a win. The other 20 kept their outcome category. These observations do not establish a general advantage for shorter bodies.

## Historical random founders

At revision b4fc034, run `node natural.mjs` to reproduce the [three populations](experiments/natural.jsonl). The history test compares outputs at equal ticks with matching current inputs and different preceding cues. The stricter directional test measures correct turns after a cue disappears. Neither test awards survival. The evidence field records paired debut outcomes with and without the transferred trait. After six rounds, 50 of 96 controllers responded to earlier cues, down from 64 at founding. Of 81 controllers with connected state, none exceeded six correct turns in twelve recall trials. Of 154 matched debuts, a donor trait changed 25 non-wins into wins and 3 wins into non-wins. The remaining 126 kept their win status. These short runs show useful transfers and declining history dependence. They provide no evidence of improved directional recall.

All older studies below predate the shared supply and geometry-only direction sensing.

## Testing strategies against shortcuts

The sibling tournament follows the historical opponent idea in [Rosin and Belew](https://pubmed.ncbi.nlm.nih.gov/10021751/). Each generation uses a frozen copy of the starting groups. A current rival, a past survivor and a rotating fixed policy each play both starting positions. Before the archive has entries, a second current rival fills in. Up to 16 distinct historical controllers are kept. These copies can never enter the population as parents.

For every brood, 14 short sensor histories and one mixed 64-tick sequence screen for duplicate wheel commands. Historical trials include an eight-second two-robot approach with no available pad energy. Swapping seats repeats the approach in reversed positions. The current and fixed trials start with cleared memory. At most three distinct candidates compete, including the inherited design. Matching equipment and starting conditions isolate circuit effects. A double shutdown earns neither side a win. Wins are primary. At equal wins the following counts break ties in order.

1. Contested wins. The candidate first entered the centre while its rival was present and also won without charging. Simultaneous entry qualifies. Returning repeatedly earns nothing.
2. Sensing-dependent wins. The candidate won both normally and with an empty pad, then failed to win the empty-pad replay with only its rival direction, proximity and contact signals held low.
3. Wins retained without charging, including any bout where neither robot drew energy.

These counts can overlap. Remaining ties use worst remaining-charge margin, then total margin and fewer IC packages. Control replays have no effect on the main population or RNG. Masking tests whether signals mattered under a specific condition. It cannot distinguish pursuit from avoidance or prove planning. No behavior is banned simply for being easy to describe.

Starting distances vary across battles. Larger batteries add mass. Damage lowers delivered torque without directly lowering commanded current. In the [fixed-policy audit](experiments/audit-after.json), a half-power spinner won 15/16 against full-power founders but 0/16 with both sides at half power. The [previous audit](experiments/audit-before.json) used the earlier physics. Low drive power remains a valid source of endurance and matched tests limit its influence on circuit selection.

### Competition check

At revision 382b461 run `node competition.mjs` for the [matched trials](experiments/competition.jsonl). Each population slot faces one separate founder controller on that founder’s chassis from both sides. Three populations give 192 trials per checkpoint. From founding to round six, wins rose from 96 to 159, empty-pad wins from 91 to 140, sensing-dependent wins from 21 to 27 and contested wins from 1 to 3. All three final contested wins came from one population. The share of wins retained without the pad fell slightly. These are repeated measurements on a small panel, with no comparison against the previous selection rules. They do not establish that active challenges became the dominant strategy.

### Historical eight-round comparison

Three populations (seeds 19, 73 and 211) ran for eight rounds each. The longest-streak survivor in each group played eight held-out founders with distinct response signatures, plus four constant policies, from both positions on standard chassis. All selection conditions used the same updated physics.

| Selection | Held-out W / D / L | Fixed W / D / L | Mean distinct responses per 32 |
| --- | --- | --- | ---: |
| [Previous selection](experiments/league-control.jsonl) | 106 / 36 / 50 | 57 / 32 / 7 | 19.3 |
| [Three trials](experiments/league-single.jsonl) | 104 / 32 / 56 | 54 / 36 / 6 | 23.7 |
| [Six paired trials](experiments/league.jsonl) | 111 / 28 / 53 | 60 / 24 / 12 | 27.3 |

The most consistent change was a wider range of responses. Paired trials had more wins and more losses than the previous selector. In particular, fixed-policy losses increased. This is a small development comparison with correlated encounters, not a guarantee of higher intelligence. Run `node audit.mjs` for the current fixed-policy audit and `node generalization.mjs` for the paired selector. The previous-selection control used evolution.js from f97d4bf with the updated simulator.

## Energy and donor experiments

The centre pad starts with 2 units per battle. Its 2.5 units per second are shared between present robots, with 85% transfer efficiency. A full battery leaves unused energy on the pad. Only a live robot can collect power. Input 7 carries the previous tick’s charging status. Even an uncontested pad supplies at most 1.7 stored units.

**Did the donor help?** reports a matched experiment on the first competitive battle of each transfer recipient. The second simulation restores exactly the overwritten parameters or circuit gates. It keeps the same mutations, rival and initial positions. Only the real fight affects survival. A useful trait from the direct rival gets first consideration and may pass with a neutral replay. Only when no direct donor is identified does the archive get a 10% draw chance, with a strictly positive replay improvement required. For archive draws, two sampled donors compete on the past effect of their trait class, with a small prior and a 25% exploration branch. This evidence is specific to the tested descendants.

The earlier `node ecology.mjs 19 6` run covered [six rounds](experiments/charging.jsonl). Across 57 debut comparisons, 9 helped win, 3 cost a win and 45 preserved win status. Six of 32 circuits responded to the charging input in a synthetic paired sequence at round six. The featured circuit won two of eight standardized trials in that round. A half-power spinner won seven of eight against full-power founders, down from eight in the [pre-pad run](experiments/pre-pad.jsonl). Saving energy remains a strong strategy. This small test does not establish general gains in intelligence. The featured circuit is tested on a standard chassis. The spinner test intentionally changes power.

## Does memory help? Historical experiment

Before the survival-only change, we ran 15 rounds for each of three seeds. At each checkpoint the two leading survivors per group faced eight held-out founders. At round zero the first two founders per group were used. Each row below represents 192 bouts per condition.

| Round | Evolved chassis | Standard chassis | Standard chassis, memory cleared every tick |
| --- | ---: | ---: | ---: |
| 0 | 93 wins | 120 | 122 |
| 15 | 136 wins | 131 | 74 |

Clearing state impaired these evolved circuits. This measures dependence on stored state in this environment. It does not establish general planning ability. Repeated opponents make trials correlated, and some populations converged to similar behavior. The [earlier baseline](experiments/original.jsonl) used different physics and selection rules, so compare conditions within a run. The JSON fields wins, standard and reset count wins per 64 bouts. Memory counts connected sequential gates, stateful counts circuits with different outputs after two cue histories, and distinct counts unique responses on that probe.

## Development

Use Node 24. Run `npm ci`, `npm test`, then `npm run dev`. Generate a static site with `npm run build`. With Chrome installed, run `node smoke.mjs` and `node mobile.mjs` against the build. Run a new survival-only experiment with `node benchmark.mjs 15`. Append a seed to run just one population.

Inspired by [Invention Machine](https://github.com/AieatAssam/invention-machine) and [MAP-Elites](https://arxiv.org/abs/1504.04909). Clocked Boolean logic follows input conditioning. Automated board checks cover a subset of layout and electrical concerns.

## 74HC indicator bench

Pause a replay, select a circuit and choose **Route & check board**. The browser compiles all operations to NAND gates and rising-edge D flip-flops, places the parts and routes signals locally. The arena uses the same compiled network. Only a passing layout exposes the KiCad board download. The BOM, legacy netlist and test vectors are available separately for inspection.

The prototype is a standalone manual indicator board. J1 pins 1 and 2 are VCC and ground, pins 3–10 follow the eight simulated inputs in order, pin 11 is the sampling clock and pin 12 clears memory when low. Pin 10 is the charging indicator. Earlier checkpoints used that input for a slow clock cue. The register clock remains on pin 11. Reset before the first vector. Allow filtered inputs to settle and read D1 and D2 before each rising edge. It has no motor drivers.

- Logic uses [SN74HC00N](https://www.ti.com/lit/ds/symlink/sn74hc00.pdf) and [SN74HC74N](https://www.ti.com/lit/ds/symlink/sn74hc74.pdf). Each IC has a local 100 nF bypass. A 10 µF polarized capacitor is near J1.
- Manual contacts use 10 kΩ bias, 47 kΩ series filtering, 220 nF, 680 nF or 1.5 µF on sensor inputs (220 nF on clock and 1 µF on reset) and two [SN74HC14N](https://www.ti.com/lit/ds/symlink/sn74hc14.pdf) Schmitt stages per channel. See [TI's debounce note](https://www.ti.com/lit/an/scea094/scea094.pdf). The nominal driven RC time constant ranges from 10.34 to 70.5 ms for sensor inputs. Actual switching depends on thresholds, source impedance and component tolerances.
- The four-layer draft uses outer signal tracks, an inner ground plane and an inner supply plane. Refill zones in KiCad. The browser checks signal continuity, copper spacing, decoupling placement, conditioning networks and 256 settled digital test vectors. It cannot validate plane fills or analogue transients.
- [Board checks](https://github.com/AieatAssam/battle-robot-evolution/actions/workflows/boards.yml) fills zones and runs KiCad 9 error-level DRC on three representative fixtures. Run locally with Docker via `bash verify-board.sh`. Every evolved design is different. Run DRC on your own board and review warnings, footprint dimensions, supply and timing margins, contact bounce, and manufacturing rules before considering a build. No physical prototype has been tested.

### Range ecology and memory experiments

[The 64-generation study](experiments/ecology.md) compares five seeds on uniform and varied ground. In **Front-runners and movement**, delayed-only channels affect later motor commands. Interactions test whether an earlier cue modifies the response to a later one. These measurements do not award fitness. An interaction alone does not establish reasoning.

### Testing survival and memory

Sensors feed the existing RC and Schmitt filters at 30 Hz. Choose continuous or pulsed optics under **New run**. Pulsed mode uses five ticks of illumination and eight ticks of darkness. The setting persists in the save. No circuit is supplied with the correct response.

Open a crossing, expand **Did memory change the winner?** and run the checks. Each counterfactual changes one controller for the encounter only, holding arrival energy and starting register bits fixed before the intervention. Clearing registers also stops independent timers. Blocking all sensor writes preserves autonomous clocks. The other two tests suppress only optical writes or swap the stored left and right bearings. All three keep present observations available to the motors. Results are diagnostic. [Long-run experiment](experiments/endurance.md).
