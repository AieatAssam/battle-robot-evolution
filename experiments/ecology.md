# Range ecology and sensor retention

## Design

Five seeds (17, 83, 141, 266, 809), four groups of eight each, 64 generations at maximum speed in Chrome per seed and version. The baseline is cb6d95c. Each version has 320 population rounds. Starting random wiring and initial robot traits are matched. Selection changes subsequent random streams. The seed is the replication unit. Descendants are related and individual bouts are not independent replications.

The first pilot on seed 17 widened starts and added longitudinal drag. The second also applied the moment of rolling resistance to rigid bodies. At generation 64 it still had 12 pivots out of 32. The final comparison narrows the range of starts, resists sideways slip of small rollers on soft ground and changes dispersal. Seed 17 was used for development. This combined comparison cannot establish which individual edit caused an observed change.

## Mechanical pressures

The old ranges had the same ground everywhere. In an eight-second straight drive with a full battery, omni wheels delivered 166 m/kJ versus 133 for tracks. On a simulated soft surface of 0.8 the figures reverse to 54 and 115 m/kJ. Reduction gearing still saves energy on both. Half-power tracks draw 86.6 J on firm ground versus 123.7 J at maximum power. The faster machine travels farther per joule but spends more per second. With both motors always commanded and survival tied to time until depletion, the cheaper drive often wins even when it covers less ground. Run `node load-study.mjs` for the matched comparisons. These are model results, not measured component specifications.

Each range has a substrate and a seeded moisture variation per round. Both solvers use the same drag and lateral response. The range solver damps individual wheel speeds. In Rapier the wheel moments sum to an angular damping term proportional to mass times squared half-track divided by inertia. Increasing softness models small rollers sinking into soil. These coefficients are hypotheses and the ordering of terrain suitability is explicitly modelled. The choice of wheels is inherited.

Earlier encounters started within 23 degrees of the pad direction. The new heading spread varies up to 69 degrees per side. A newborn moves between ranges every five rounds instead of uprooting the longest-surviving local adult. The newcomer uses the receiving nest. No fitness terms or gate bonuses changed.

## Measurement

The old immediate probe toggles each sensor at the decision tick. The extended probe also pulses each channel against four backgrounds and follows both motor bits for 12 ticks. It counts the union with the old probe. An interaction requires the effect of the tick-zero pulse on a motor at tick 12 to depend on a different pulse at tick six. All four histories have identical final inputs. This can detect simple gated memory. The synthetic backgrounds are diagnostic and can include unusual combinations. Zero means undetected under these tests.

For each final leader we match the controller to eight unseen bodies against their original controllers, playing both seats (320 bouts per version). Both populations face the same test terrain, bodies, starts and opponent circuits. One control clears all flip-flops each tick. Another swaps left and right only during writes to state, preserving the actual current observation for the motor decision and the phase of independent timers. This probes whether the direction stored in memory helps. It does not isolate long delays from a single tick of filtering. The existing paired directional recall test provides a separate check. No diagnostic enters selection.

The final live round is replayed to count participants receiving charge and changes in conditioned signals sampled at 15 Hz. Short pulses may be missed. The full-population survey includes new offspring. Its wired counts are structural paths, direct counts are immediate effects and responsive counts include later effects. Channels 2–4 describe proximity and boundaries or the optional pad pickup, depending on each robot.

## Reproduction

Use separate build directories for the baseline and revised version. Run the following commands for each production build with its own prefix. Use the revised audit scripts for both. The baseline build needs the original commit's simulator. To reproduce the paired panel, use a clean new browser context for each seed as sample-runs does.

```sh
npm run build
node sample-runs.mjs /tmp/pop dist 64 17 83 141 266 809
node ecology-audit.mjs /tmp/pop 17 83 141 266 809 > /tmp/pop.jsonl
node sensor-survey.mjs /tmp/pop 17 83 141 266 809 > /tmp/sensors.jsonl
node ecology-summary.mjs /tmp/pop.jsonl
```

## What an evolved memory cell did

[Robot 1898 from seed 266](leader-266.json) was selected after inspecting the leaders. Signal 13 inverts the right bearing. It enables the latch on signal 15 to sample input 4 while that bearing is absent. While the right bearing is present, the latch instead retains its previous value. That value and the low-battery signal feed a majority gate, and the latch also connects to the left output logic. This is a concrete conditional memory mechanism.

Run `node latch-audit.mjs` to compare it with a permanently enabled latch (one tick of delay) and a direct wire on 32 additional matched bodies in both seats. On mixed sensor hardware, the intact controller won 37/64, against 31/64 for either control. With the original boundary sensor mapping on all bodies, all three won 59/64. The apparent advantage depends on the test setting. A functional latch does not establish that the lineage selected it for remembering boundaries. The circuit was chosen post hoc.

## Generation 64 results

[Baseline leaders and habitat](ecology-before.jsonl) · [Revised leaders and habitat](ecology-after.jsonl) · [Baseline population](sensors-before.jsonl) · [Revised population](sensors-after.jsonl)

| Measure | Baseline | Revised |
| --- | ---: | ---: |
| Omni wheels, all 160 | 146 | 62 |
| Minimum motor power, all 160 | 153 | 154 |
| Reduction gearing, 20 leaders | 20 | 20 |
| Pivots in the last roaming sample, all 160 | 4 | 0 |
| Charged in last encounter, all 160 | 155 | 126 |
| Mean responsive inputs, all 160 | 3.16 | 3.34 |
| Delayed-only channel effects across 160 | 94 | 147 |
| Any interaction, all 160 | 6 | 42 |
| Directional recall, all 160 | 14 | 3 |
| Mean responsive inputs, 20 leaders | 3.25 | 3.15 |
| Held-out wins in 320 trials | 159 | 183 |
| Wins with reflected memory writes | 161 | 179 |
| Wins with all memory cleared | 149 | 185 |

The original population lost sensor variety in the mix of signals rather than the average number of inputs. At founding, 102/160 had pad pickups, dropping to 12/160 on uniform ground and 21/160 on varied ground. A pickup draws power and replaces three channels. Almost everyone charged on uniform ground without needing to locate the pad. The two inputs normally used for boundaries accounted for 207 of 384 immediate responses at the baseline endpoint versus 145 of 371 after the changes. The two directional inputs together rose from 38 to 86 responses. These are associations, and a channel can have a different meaning on a pickup-equipped robot.

The five seed-level differences in held-out wins were −7, +17, +4, +8 and +2. The interaction count started at 50 in both groups. The revised population retained more of this behaviour but had fewer directional recall responses. Resetting state slightly improved the revised aggregate. Reflecting only bearing writes cost four wins in aggregate, all of the net change coming from two seeds. The data support local wheel specialisation and persistence of conditional state. They do not demonstrate general reasoning, or reliable selection for memory. The next experiment should isolate the drive economics and test whether directional information remains predictive long enough for recall to pay off.
