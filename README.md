# Relay · Battle Robot Evolution

[Open the lab](https://aieatassam.github.io/battle-robot-evolution/) · [Experiment data](experiments/updated.jsonl) · [Developer handoff](handoff.md)

Can a circuit remember which way to turn when its sensors go dark? Watch 32 simulated sumo robots compete, pause a replay and inspect the signals that drove each wheel. Everything runs in your browser. No API keys or accounts required.

![A sumo replay with the evolution dashboard and gene archive](experiments/arena.png)

## Try an experiment

1. Choose **New run** and enter seed 19. Set all four traits to 1 to start with equivalent chassis, or leave fields blank for variation.
2. Watch the directional memory chart. Every second, the robots lose both direction signals for six simulation ticks.
3. Pause, scrub the replay and select a gate in **Logic probe**. The trace compares sampled inputs, the selected gate and both wheel commands. The schematic and Verilog exports document the digital model.
4. Inspect the gene archive. A positive value estimates how much worse a defeated robot did when one of its traits was replaced with its rival's equivalent.
5. Save a JSON checkpoint before starting another run. Autosave is local to this browser.

Four groups evolve in a web worker. Winners survive, while a tournament among their offspring decides who takes each vacated slot. Siblings compete against the same outside challenger. Some mutations introduce paired registers. Selection rewards tracking, remembering a cue, reversing course and responding to an edge. Every fifth round, leading survivors migrate. Rapier handles collisions and wheel impulses. Motors and batteries use simplified models.

## Does memory help?

We ran 15 rounds for each of three seeds. At each checkpoint the two leading survivors per group faced eight held-out founders. At round zero the first two founders per group were used. Each row below represents 192 bouts per condition.

| Round | Evolved chassis | Standard chassis | Standard chassis, memory cleared every tick |
| --- | ---: | ---: | ---: |
| 0 | 93 wins | 120 | 122 |
| 15 | 136 wins | 131 | 74 |

Clearing state impaired these evolved circuits. This measures dependence on stored state in this environment. It does not establish general planning ability. Repeated opponents make trials correlated, and some populations converged to similar behavior. The [earlier baseline](experiments/original.jsonl) used different physics and selection rules, so compare conditions within a run. The JSON fields wins, standard and reset count wins per 64 bouts. Memory counts connected sequential gates, stateful counts circuits with different outputs after two cue histories, and distinct counts unique responses on that probe.

## Development

Use Node 24. Run `npm ci`, `npm test`, then `npm run dev`. Generate a static site with `npm run build`. With Chrome installed, run `node smoke.mjs` and `node mobile.mjs` against the build. Reproduce the experiment with `node benchmark.mjs 15`. Append a seed to run just one population.

Inspired by [Invention Machine](https://github.com/AieatAssam/invention-machine) and [MAP-Elites](https://arxiv.org/abs/1504.04909). Circuit simulation is clocked Boolean logic. The exports have no analogue, layout or manufacturing validation.
