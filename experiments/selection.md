# Selection and movement study

The question was whether more elaborate behaviour can survive without explicit rewards for memory, circuit size or moving in a particular way. A constant motor command has low output entropy too. Minimizing entropy could actively favour a stuck controller.

Three maximum-speed Chrome runs per build used seeds 29, 91 and 337 with 32 robots each. At rounds 0, 4, 8 and 12, the audit took the longest surviving robot from each group, breaking ties by pool order. The first sample consists of founders. The linked files include every leader’s connected wiring, physical traits and probe results. Later versions change the random draws, so these are comparisons of related runs, not isolated causal estimates.

| Cumulative build at round 12 | Pivots / 96 | Distinct responses¹ | Sensitive inputs² | Chain depth² | Intact wins / 96 | Reset wins / 96 |
|---|---:|---:|---:|---:|---:|---:|
| [7102875](baseline-runs.jsonl) | 15 | 56 | 1.75 | 3.67 | 79 | 58 |
| [1. Turning resistance and spare-gate variation](iter1-runs.jsonl) | 9 | 50 | 2.25 | 3.33 | 78 | 55 |
| [2. Smoother friction, wall stall, carryover charge and smaller edits](iter2-runs.jsonl) | 15 | 66 | 2.83 | 3.33 | 67 | 53 |
| [3. Finite recharge and pre-graft drift](iter3-runs.jsonl) | 12 | 55 | 2.08 | 3.08 | 86 | 75 |
| [4. Carryover registers and backup donor tests](iter4-runs.jsonl) | 5 | 59 | 2.58 | 3.25 | 91 | 83 |

¹ Sum of distinct 14-episode motor signatures within each population. The same signature may appear in multiple populations.

² Average over 12 leaders. Sensitive inputs count channels where toggling a current bit changed an output in at least one of 16 contexts. This misses delayed effects. Depth is the longest connected path in gate slots and includes registers. Neither measures reasoning.

## Common tests

- Movement uses the frozen 7102875 woodland, with an unfamiliar panel of chassis generated once from seed 61723 and starting geometry from seed 932128. The same slot gets the same hardware on each build. A pivot requires over one turn of accumulated yaw and under 0.5 m of travel in eight seconds. The separate ownSpin column uses each population's own hardware and home positions on the same frozen simulator. These are controller transfers. Live dashboard samples use current physics.
- [Memory audit](memory-audit.jsonl) uses the final simulator and eight fixed unseen founder circuits from seed 1138259. Each leader runs in the first seat against all eight on the opponent's hardware with identical initial conditions. Repeating with its registers cleared on every tick tests dependence on state, including autonomous clocks. Removing state cost the final leaders 13 wins and rescued five. The baseline lost 21 wins and regained none. Higher intact performance did not make state more indispensable. Opponents repeat and seat effects are possible.
- [Seed 551](holdout-551.jsonl) was a separate 40-round maximum-speed run. It ended with zero detected pivots and 10–13 connected gates in each of the four leaders. All four used reduction gearing, omni wheels and minimum motor power. None changed its final drive decision in response to a direction cue followed by 2, 5 or 7 identical intervening samples. Persistent mechanical convergence and poor cue retention remain open problems.

## Reproduction

With a local production build and Chrome, run the commands below from the repository root. The second argument to audit-runs is a checkout or git archive of revision 7102875. Keep the raw checkpoint prefix outside the repository. Historical intermediate builds are represented by the logged samples. The commands sample the current implementation.

```sh
npm run build
node sample-runs.mjs /tmp/lab dist 12 29 91 337
node audit-runs.mjs /tmp/lab /path/to/7102875
node memory-audit.mjs
node sample-runs.mjs /tmp/hold dist 40 551
```

The 40-round checkpoint contains the dashboard samples in its samples field. Results reflect this simulator's approximations and a small set of seeds.

## Mixed starts

The previous tournament cleared memory before every trial. Live encounters carry charge and register bits forward. The historical seats now start after a two-robot approach with an empty pad, using the roaming model. The other four seats still start fresh. A 64-tick mixed sequence lets the duplicate filter distinguish some long pipelines and uncommon input combinations. No points are awarded for the sequence or for retaining memory.

Maximum speed in Chrome, seeds 29, 91 and 337 at round 12. The same held-out panel tested each leader with and without resetting its registers every tick. Counts are pooled over 12 leaders. Pivots use the common chassis panel. The intermediate design warmed both non-fixed opponents and used 256 synthetic steps. That design gave synthetic sequences more weight than natural histories when selecting variants.

| Version | Wins / 96 | Reset wins | Mean depth | Connected gates | Influential inputs | Pivots / 96 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Prior | 91 | 83 | 3.25 | 5.92 | 2.58 | 5 |
| Two warm opponents | 87 | 61 | 3.50 | 6.17 | 1.50 | 5 |
| [Mixed](mixed-runs.jsonl) | 93 | 64 | 4.00 | 7.08 | 1.83 | 6 |

In the mixed run memory helped in 30 cases and hurt in one. The net advantage by seed was +16, −1, +14. Periodic clocks can produce this effect. None of the 12 leaders passed the directional retention probe. All versions showed four distinct gear and wheel combinations across the leaders. These are exploratory comparisons on reused seeds, with two simultaneous changes. Run audit-runs with the repository root as its second argument for this table, then memory-audit for the paired trials.

At round 40 on [seed 551](mixed-551.jsonl), leader 1203 responded to a prior directional cue at one of three delays. All four leaders again had minimum power, reduction gearing and omni wheels. One of 32 robots pivoted. The single positive probe warrants further replication.
