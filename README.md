# Relay · Battle Robot Evolution

[Open the lab](https://aieatassam.github.io/battle-robot-evolution/) · [Experiment data](experiments/charging.jsonl) · [Developer handoff](handoff.md)

Can a circuit remember which way to turn when its sensors go dark? Watch 32 simulated sumo robots compete, pause a replay and inspect the signals that drove each wheel. Everything runs in your browser. No API keys or accounts required.

![A sumo replay with the evolution dashboard and gene archive](experiments/arena.png)

## Try an experiment

1. Choose **New run** and enter seed 19. Set all six traits to 1 to start with equivalent chassis, or leave fields blank for variation.
2. Watch the directional memory chart. Every second, the robots lose both direction signals for six simulation ticks.
3. Pause, scrub the replay and select a gate in **Logic probe**. The trace compares sampled inputs, the selected gate and both wheel commands. The schematic and Verilog exports document the digital model.
4. Inspect the gene archive. A positive value estimates how much worse a defeated robot did when one of its traits was replaced with its rival's equivalent.
5. Save a JSON checkpoint before starting another run. Autosave is local to this browser.

Four groups evolve in a web worker. Winners survive, while a tournament among their offspring decides who takes each vacated slot. Siblings compete against the same outside challenger. Some mutations introduce paired registers. A directional memory probe nominates a candidate for sibling trials. Only survival determines a battle winner. Every fifth round, survivors with the longest streaks migrate. Rapier handles collisions and wheel impulses. Motors and batteries use simplified models.

## Survival rules

A circular wall holds the entire chassis inside the arena. There is no time limit. A battery reaching zero or structural failure ends a life. If both shut down together, two unrelated founders replace them. A surviving parent gets one offspring slot. Its sibling trials use separate simulation copies. If none survive those trials, the longest-lived design is selected for the slot. Cost and control affect which replay is featured.

Steady contact causes no wear. New impacts above a compliance threshold dissipate energy based on relative normal speed and effective mass. Armour trades added mass for reduced hull loss. Hull damage reduces available torque. Every four simulated seconds an abstract arena surge temporarily reduces drive and drains charge. Insulation shortens that disruption. These are simplified game models with no measured material calibration.

## Energy and donor experiments

The centre pad starts with 8 units per battle. Its 2.5 units per second are shared between present robots, with 85% transfer efficiency. A full battery leaves unused energy on the pad. Only a live robot can collect power. Input 7 carries the previous tick’s charging status. Turning costs energy through a simplified tread scrub term.

**Did the donor help?** reports a matched experiment on the first competitive battle of each transfer recipient. The second simulation restores exactly the overwritten parameters or circuit gates. It keeps the same mutations, rival and initial positions. Only the real fight affects survival. For archive draws, two sampled donors compete on the past effect of their trait class, with a small prior and a 25% exploration branch. This evidence is specific to the tested descendants.

Run `node ecology.mjs 19 6` to repeat [six rounds](experiments/charging.jsonl). Across 57 debut comparisons, 9 helped win, 3 cost a win and 45 preserved win status. Six of 32 circuits responded to the charging input in a synthetic paired sequence at round six. The featured circuit won two of eight standardized trials in that round. A half-power spinner won seven of eight against full-power founders, down from eight in the [pre-pad run](experiments/pre-pad.jsonl). Saving energy remains a strong strategy. This small test does not establish general gains in intelligence. The featured circuit is tested on a standard chassis. The spinner test intentionally changes power.

## Does memory help? Historical experiment

Before the survival-only change, we ran 15 rounds for each of three seeds. At each checkpoint the two leading survivors per group faced eight held-out founders. At round zero the first two founders per group were used. Each row below represents 192 bouts per condition.

| Round | Evolved chassis | Standard chassis | Standard chassis, memory cleared every tick |
| --- | ---: | ---: | ---: |
| 0 | 93 wins | 120 | 122 |
| 15 | 136 wins | 131 | 74 |

Clearing state impaired these evolved circuits. This measures dependence on stored state in this environment. It does not establish general planning ability. Repeated opponents make trials correlated, and some populations converged to similar behavior. The [earlier baseline](experiments/original.jsonl) used different physics and selection rules, so compare conditions within a run. The JSON fields wins, standard and reset count wins per 64 bouts. Memory counts connected sequential gates, stateful counts circuits with different outputs after two cue histories, and distinct counts unique responses on that probe.

## Development

Use Node 24. Run `npm ci`, `npm test`, then `npm run dev`. Generate a static site with `npm run build`. With Chrome installed, run `node smoke.mjs` and `node mobile.mjs` against the build. Run a new survival-only experiment with `node benchmark.mjs 15`. Append a seed to run just one population.

Inspired by [Invention Machine](https://github.com/AieatAssam/invention-machine) and [MAP-Elites](https://arxiv.org/abs/1504.04909). Circuit simulation is clocked Boolean logic. The exports have no analogue, layout or manufacturing validation.

## 74HC indicator bench

Pause a replay, select a circuit and choose **Route & check board**. The browser compiles all operations to NAND gates and rising-edge D flip-flops, places the parts and routes signals locally. The arena uses the same compiled network. Only a passing layout exposes the KiCad board download. The BOM, legacy netlist and test vectors are available separately for inspection.

The prototype is a standalone manual indicator board. J1 pins 1 and 2 are VCC and ground, pins 3–10 follow the eight simulated inputs in order, pin 11 is the sampling clock and pin 12 clears memory when low. Pin 10 is the charging indicator. Earlier checkpoints used that input for a slow clock cue. The register clock remains on pin 11. Reset before the first vector. Allow filtered inputs to settle and read D1 and D2 before each rising edge. It has no motor drivers.

- Logic uses [SN74HC00N](https://www.ti.com/lit/ds/symlink/sn74hc00.pdf) and [SN74HC74N](https://www.ti.com/lit/ds/symlink/sn74hc74.pdf). Each IC has a local 100 nF bypass. A 10 µF polarized capacitor is near J1.
- Manual contacts use 10 kΩ bias, 47 kΩ series filtering, 220 nF to ground (1 µF on reset) and two [SN74HC14N](https://www.ti.com/lit/ds/symlink/sn74hc14.pdf) Schmitt stages per channel. See [TI's debounce note](https://www.ti.com/lit/an/scea094/scea094.pdf). The nominal driven RC time constant is 10.34 ms for ordinary inputs. Actual switching depends on thresholds, source impedance and component tolerances.
- The four-layer draft uses outer signal tracks, an inner ground plane and an inner supply plane. Refill zones in KiCad. The browser checks signal continuity, copper spacing, decoupling placement, conditioning networks and 256 settled digital test vectors. It cannot validate plane fills or analogue transients.
- [Board checks](https://github.com/AieatAssam/battle-robot-evolution/actions/workflows/boards.yml) fills zones and runs KiCad 9 error-level DRC on two representative fixtures. Run locally with Docker via `bash verify-board.sh`. Every evolved design is different. Run DRC on your own board and review warnings, footprint dimensions, supply and timing margins, contact bounce, and manufacturing rules before considering a build. No physical prototype has been tested.
