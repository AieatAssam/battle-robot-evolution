# Survival after mechanical convergence

## Method

Continue five matched 32-robot populations (17, 83, 141, 266, 809) from the generation 64 saves of the [previous study](ecology.md) through generation 128 in Chrome at maximum speed. Each branch starts with the same ID, RNG, hall, vault, controller and chassis state as its counterparts. The subsequent random histories can diverge. Descendants are related, so five seeds are five replicates.

The baseline continues 59ae485. Two single-seed exploratory runs on 17 tested 0.88 A, then 0.57 A with reflected continuous mutations. At 0.88 A three of four endpoint leaders kept minimum power and reduction gearing. At 0.57 A large motors and low ratios could save energy against a wall. The 0.76 A runs also raise centre-pad transfer from 0.75 to 2.5 units/s, leaving its reserve at two units. All experimental runs pulse optical sensing and model rotor losses. The final branch moves some of the starting allocation into local inductive charging. The floor has its own finite stores. Total available energy is not matched to the uniform branch. This comparison tests a change to resource distribution and amount together.

Run `node motor-survey.mjs` for an eight-second matched drive comparison. On firm ground with the revised model, a minimum-power motor with reduction travels 8.51 m on 82.94 J. Maximum power with overdrive travels 7.57 m on 70.85 J. Mid-power direct drive travels 10.24 m on 91.87 J. Winding resistance falls as power increases, reducing copper loss at fixed current. Larger rotors lose more energy at high shaft speeds. Short gearing multiplies torque and rotor drag. These are illustrative parameters without hardware calibration.

The battery voltage solution treats an unsaturated branch as resistive with back EMF, a current-limited branch as a constant power load and a freewheeling branch as drawing no supply power. Energy accounting includes auxiliary draw, internal cell loss, copper loss, transmission loss, rotor drag and signed mechanical output. The simulation does not model switching transients. Scalar mutations reflect at each bound instead of clipping every outward mutation to a clone. No score is awarded for a particular power, distance, memory cell, sensor count or logic depth.

## Reading the tests

Four longest-streak controllers per seed each play eight unfamiliar matched chassis in both seats. All versions face the same revised encounter physics, with fresh registers. Each of the 320 games per version is compared with three interventions. Reset clears all registers. Dark suppresses optical inputs only on writes. Mirror swaps direction only on writes. Dark and mirror leave current sensor values and free-running clocks intact. Differences include the consequences of taking a different path later. A single delay or an edge detector can help without implying reasoning.

The final live round is also replayed with each side independently intervened upon, preserving its actual arrival state. These counts are over 160 participants, not 160 independent encounters. Tests do not intervene during roaming. Near-minimum power means at most 0.55, near-maximum at least 1.45. Movement figures use the last eight-second roaming sample. A stalled leader can have a short path without meeting the pivot definition. The seed used in the pilot studies is part of the five.

## Reproduction

Build 59ae485 in a separate checkout and use its dist directory for both the founder run and baseline continuation. With Chrome installed, run these commands from the updated checkout. Keep temporary checkpoints outside the repository. The intermediate uniform-recharge branch is archived as measurements. Reproducing it requires setting the roaming allocation back to 8–14 and disabling the floor in roaming.js while retaining the new driver, optical timing and encounter pad.

```sh
npm run build
node sample-runs.mjs /tmp/source /path/to/59ae485/dist 64 17 83 141 266 809
START_ROUND=64 FROM=/tmp/source node sample-runs.mjs /tmp/old /path/to/59ae485/dist 128 17 83 141 266 809
START_ROUND=64 FROM=/tmp/source node sample-runs.mjs /tmp/new dist 128 17 83 141 266 809
node endurance.mjs /tmp/old 17 83 141 266 809 > /tmp/before.jsonl
node endurance.mjs /tmp/new 17 83 141 266 809 > /tmp/after.jsonl
node endurance-summary.mjs /tmp/before.jsonl /tmp/after.jsonl
node field-memory.mjs /tmp/old 17 83 141 266 809
node field-memory.mjs /tmp/new 17 83 141 266 809
```

The field-memory script uses generations 80, 96, 112 and 128. It tests all 640 participant appearances per version. In addition to the controls above, the clock control holds every sensor low for register writes, leaving the high rail and independent oscillators intact. Actual present inputs still drive the outputs. This isolates dependence on sensor history more closely than resets. It can still count useful one-tick delays and timing triggered by a signal. Win totals for interventions are summed over separate one-sided reruns. The opponent never loses memory at the same time.

## Model variants and reproducibility

The second tile branch kept the same drivetrain and floor with continuous sensing. For the pulsed branch, set PULSED=1 on the continuation command. Set PULSED=0 for continuous sensing. The stored run setting controls both the live and matched approaches. The holdout panel always uses field 1 to make all controller comparisons against a common challenge. Old encounters without a field value retain the original dynamics. The held-out panel and the field-memory experiment answer different questions. A controller can transfer well to unfamiliar bodies but fare poorly against its own relatives.

## Results at generation 128

| Measure | [Prior](endurance-before.jsonl) | [Regulated, uniform supply](endurance-uniform.jsonl) | [Tiles, pulsed](endurance-pulsed.jsonl) | [Tiles, continuous](endurance-continuous.jsonl) |
| --- | ---: | ---: | ---: | ---: |
| Near minimum power / 160 | 152 | 7 | 87 | 99 |
| Near maximum power / 160 | 0 | 120 | 48 | 51 |
| Overdrive / direct / reduction | 4 / 4 / 152 | 80 / 62 / 18 | 18 / 37 / 105 | 28 / 23 / 109 |
| Pivots / 160 | 12 | 1 | 3 | 2 |
| Mean leader travel (m) | 8.68 | 1.13 | 6.63 | 6.89 |
| Leaders under 0.5 m / 20 | 0 | 13 | 3 | 0 |
| Mean responsive inputs | 3.00 | 3.45 | 2.90 | 3.65 |
| Directional recall / 20 | 3 | 1 | 1 | 1 |
| Two-cue interactions / 20 | 4 | 5 | 3 | 5 |
| Held-out wins / 320 | 208 | 259 | 228 | 211 |
| Held-out wins with reset | 172 | 219 | 172 | 186 |
| Held-out wins without optical writes | 215 | 261 | 230 | 227 |

I chose continuous sensing by default. The uniform alternative produced strong panel scores but 13 of 20 leaders barely moved. Pulsing hurt the measured benefit of storing observations. With tiles and continuous optics the mechanical split is heavily seed-dependent. In the final three seeds 30, 31 and 31 of 32 still had reduction gearing. In the first two seeds, 24 and 27 of 32 were near maximum power. The previous global convergence weakened but there is still local convergence. In the held-out panel, the large cost of optical writes for seed 809 accounts for 14 of the aggregate 16 lost wins. The low directional recall count and poor transfer argue against interpreting this as general reasoning.

## Does storing observations help?

| Four sampled rounds, 640 appearances per branch | [Prior](field-before.jsonl) | [Tiles, pulsed](field-pulsed.jsonl) | [Tiles, continuous](field-continuous.jsonl) |
| --- | ---: | ---: | ---: |
| Original wins | 311 | 320 | 318 |
| Cleared registers | 201 | 220 | 263 |
| Blocked sensor writes, clocks running | 256 | 314 | 297 |
| Sensor history helped / hurt | 59 / 4 | 13 / 7 | 25 / 4 |
| Blocked optical writes | 267 | 310 | 304 |
| Reflected bearing writes | 307 | 317 | 316 |

Continuous sensing produced a net 21 wins from sensor history compared with six under pulsing and 55 in the original model. Per-seed net effects for continuous sensing were +3, +10, +4, 0 and +4. The model has demonstrated useful memory in actual encounters but has not surpassed the old baseline on that measure. The original baseline already benefited from memory more than the earlier direction-only probe suggested. To review these totals run `node endurance-summary.mjs experiments/endurance-*.jsonl experiments/field-*.jsonl`. The separate controls can overlap and cannot be added together.
