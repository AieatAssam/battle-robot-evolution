# Relay handoff

Single app at repository root. Node 24. Run npm ci, npm test, npm run dev or npm run build. With Chrome installed run node smoke.mjs and node mobile.mjs after building. Pages workflow targets main and dist with relative asset paths. Pages uses GitHub Actions. No runtime services, keys or CDN. Public repository is AieatAssam/battle-robot-evolution.

## Architecture

- main.js owns playback, JSON import/export and localStorage autosave. A checkpoint contains the last complete round and RNG, not the viewed replay. New run accepts a uint32 seed and optional fixed mass, power, capacity and grip from 0.5 to 1.5. Blank traits vary. Reload continues from the next round. Version 2 only.
- worker.js dispatches four or eight groups to island-worker.js. Maximum concurrency is six on desktop and two on touch devices. A failed pool falls back to local execution. main.js suspends hidden-tab requests except in Max + background mode and always respects pause. habitat.js is the default. arena.js renders the selected conflict. The chart covers up to 60 rounds, including unseen ones.
- sim.js uses Rapier 2D at 30 Hz, samples at 15 Hz, and frees worlds after each match. Energy units and wear are heuristic. logic.js evaluates 16 ordered Boolean gates, including ticked memory. The SVG and Verilog describe a digital simulation bench. No voltage, timing closure, analogue circuits or fabrication validation.
- evolution.js pairs robots using roaming.js, eliminates losers, selects one offspring per winner in a cross-group sibling tournament and exchanges one newborn per range every five rounds. Rank includes streak, control, tracking, recall and reversal tests, energy use, damage and build cost. The latter two cost models need calibration.
- harvest.js tests every differing trait from sufficiently intact losers with a same-seed replacement replay. The 135 slots cover fifteen trait types by three remaining energy bands by three center-control bands. Keep the largest positive drop in survival ticks per niche. The strongest local candidate gets a winner-side trial. Without a local candidate, sample the vault with 10% probability. A changed hybrid surviving with at least as much remaining charge transfers its trait after mutation. Complete upstream gates are copied at matching addresses, so shared circuitry can affect both outputs. Debut wins count the first actual match after transfer.

## Evidence and limits

Design references include [Invention Machine](https://github.com/AieatAssam/invention-machine), [selection and inheritance](https://www.open.edu/openlearn/nature-environment/natural-history/evolution-through-natural-selection/content-section-4.1) and [MAP-Elites](https://arxiv.org/abs/1504.04909). The loser archive adapts the diversity idea. Single-opponent score changes are contextual and debut wins are observational. Improvement and deliberate preservation have not been demonstrated. Wear applies to the entire body. Next compare transfer versus mutation alone across paired seeds and held-out rivals. Consider localized wear, evolving topology and more detailed energy storage on a noncombat bench. Test actual iOS Safari and Android hardware.

Use cheap agents for isolated modules and tests, mid tier for integration, top tier only for unresolved architecture. Update this document as features change.

## Experiment notes

Run node benchmark.mjs 15 for the three-seed study. See README.md and experiments/. cognition.js tests paired histories and generates random wiring and general mutations. Signal traces sample at half the logic frequency and can miss short pulses. sim.js models contact impulses, traction, motor loading and overlapping sensor sectors. The fifth fight argument resets only the first controller for the ablation study. Legacy version 2 saves retain genomes but outcomes change under the new physics and synchronous semantics. Future comparisons should randomize blackout duration and vary the held-out opponents. Identify overfitting before increasing memory rewards.

## Hardware bench and Pages checks

lower.js compiles all gates into NANDs and D flip-flops. sim.js uses the compiled network. logic.js is the reference for the equivalence tests. hardware.js maps packages, manual inputs and LEDs. placement.js, router.js and kicad.js emit the four-layer prototype. pcb-worker.js invokes preflight.js and copper.js in the browser. A failed check blocks board download. Browser tests require Chrome. Run npm run build, node mobile.mjs and node smoke.mjs. The Board checks workflow uses the official KiCad image to fill planes and run error-level DRC on sample.mjs with and without --memory. It runs separately from Pages. Individual user designs never leave the browser. See README.md for limitations and part sources.

## Survival update

Rules supersede the historical experiment results. No ring-outs or timeout decisions. See damage.js and sim.js. The fixed radial constraint preserves tangential velocity. Only a new closing impact above threshold can harm the hull. Armour and insulation are inherited and harvestable. Arena interference is a fictional status effect, independent of the LED board. A double shutdown seeds two unrelated founders. Donor ablations compare survival duration. Streaks choose migration. upgrade() supplies missing protection traits to legacy checkpoints. Historical ranking and donor values use the earlier scoring scale. Start a new run for comparable data.

## Shared power and paired donor trials

energy.js conserves a finite shared reserve. Charging status replaces the former slow clock cue on signal 7 (J1 pin 10). Tick remains independent. Old circuits still load but may behave differently. evidence.js keeps a minimal undo patch for one competitive debut, so old saves without patches contribute to ordinary debut wins only. The paired replay never changes survival or advances the population RNG. Only real changes count as transfers. See experiments/charging.jsonl and node ecology.mjs 19 6. Energy thrift still dominates many matches. Compare matched-power controllers across more seeds before retuning. Pick a genealogy crossing to open a replay. Save and autosave only contain completed rounds.

## Paired selection

league.js runs three matched-chassis opponent pairs, preserving the winner-only reproduction rule. diversity.js deduplicates candidate motor responses before and after inheritance. The hall array is optional in v2 saves and stores up to 16 detached snapshots. Worker metrics describe completed rounds. The sibling record belongs to the featured replay. The tests include seat bias, distinctness, stale archive validation and early stopping on repeated mutations. Battery capacity adds mass, and grip, damage and sensor geometry changed since the historical benchmarks.

Run node audit.mjs and node generalization.mjs. See README for controls. The league-control run swapped only evolution.js for f97d4bf. The single-leg run alternated sides across the three opponents, one bout apiece. The paired version increased diversity but also lost more often against constants. Next run a fresh, larger panel with previously unseen seeds and compare win, draw and loss counts separately. Avoid tuning against the reported panel.

## Random wiring and drive model

Browser founders default to random wiring. Pass {randomWiring:1} to start for equivalent experiments. Omission preserves reference founders for legacy scripts and v2 saves. A saved boolean also controls replacement founders. Previous checkpoints load under the new physics and outcomes may change. drive.js computes load-dependent voltage, back EMF, copper heat and cooling. Insulation now means thermal insulation. Measured constants and physical validation are absent. No scripted outages or shocks. The LED board remains a logic demonstration only.

Run node natural.mjs for the random-founder study. Compare history-dependent outputs, directional recall, distinct commands and paired debut evidence separately. Check longer runs on independent seeds before concluding useful memory evolved. A preliminary draw-favouring selector increased held-out losses and was discarded.

## Evolving exterior

chassis.js owns the footprint, axle spacing, panel area and exact radial clearance. sim.js uses a Rapier convex hull, and arena.js uses the same vertices in the replay and comparison portraits. Body-local coordinates are [forward, lateral]. The three shape genes default to 1 for migrated checkpoints. Random founders vary across all nine physical traits. Preview the selected offspring from best.offspring since the current population may have advanced beyond the featured replay. Run node morphology.mjs for the six-round comparison in experiments/morphology.jsonl. Earlier studies predate polygon collisions. The radial wall approximation omits contact torque and wear still uses centre closing speed. No packing or vertical dynamics are simulated.

## Competition and scavenging

energy.js limits the shared reserve to 2 units at 0.75 per second. league.js verifies winning sibling legs using the same seed, swapping neither chassis nor seats during controls. Empty-pad survival qualifies a win for further checks. Contested first entry, reliance on rival signals and empty-pad wins break ties in that order. Direct grafts have priority. An archive fallback now requires positive replay improvement. No bonus power or damage is granted. Run node competition.mjs to compare matched-chassis controllers against separate founder panels at rounds 0, 3 and 6. Contest credits can be sparse. Signal dependence includes avoidance. Matched replays add worker time on mobile. Historical results predate these rules.

## Woodland revision

planRound freezes the current genomes and allocates eight ID slots per group to accommodate simultaneous shutdowns. solveIsland works independently. finishRound merges archives, counter deltas and events in island order. Use the same functions for Node and worker runs. Tests cover reversed completion order. Ancestor history retains 256 events. Watch the 4 MB JSON import cap if expanding it. For a legacy v2 save upgrade assigns standard sensing to existing bots. Migration can reposition the exchanged survivor inside its new range.

The map uses 240 drive steps and 51 display samples. Rapier runs in encounters. Movement controls pairings. Remaining unmatched robots use closest paths. Conflicts reset poses and retain charge and register bits. Optical and magnetic sites use senses.js. Beacon input positions 2–4 substitute pad proximity and directions for near and edge signals. Keep the pin map visible in the logic lab. For tests use browser-fixture.mjs since synthetic browser routing can miss nested workers. Run node woodland.mjs and node throughput.mjs. Seed 29 showed no directional recall after 12 rounds. No evidence yet that faster runs improve generalization.

## Component revision

components.js defines discrete gear, wheels and filter genes. Legacy living robots and stored replay bodies migrate to direct drive, tracks and 220 nF. Keep all three in mutation, harvesting and validation. An old stored encounter is re-simulated under current physics. New founder RNG sequences differ. The indicator bench requires the selected filter value in board, design and preflight. Slow sensor channels use a 47k series resistance when driven and 57k when released, with assumed 70/30 percent thresholds. bench-analysis.js estimates static path depth, data loading and input delay. The board vectors operate on settled inputs. sample.mjs --filtered exercises all five new operators and 1.5 µF filters in CI. Use node component-study.mjs for the study. Verify actual capacitor fit separately before any fabrication. Gate Verilog was generated but no HDL simulator was available locally.

## Long-run selection

Read experiments/selection.md before tuning. Roaming assigns absolute arrival energy and a slot-addressed register mask. sim.js converts this to the compact register order used by lower.js. Neither is inherited. Restoring a different operator clears that register. Replay experiments hold arrival conditions fixed and do not rerun the woodland. scrub.js models a bounded, speed-dependent yaw resistance. diagnostics.js samples live leaders in worker.js independently of the population random stream. Saved checkpoints include up to 60 samples. Use sample-runs.mjs for real maximum-speed Chrome runs and memory-audit.mjs for held-out comparisons. Next investigate persistent mechanical convergence and delayed sensory influence on new seeds. Lower output entropy can also mean a constant drive. Never infer planning from gate depth alone.

## Mixed starts follow-up

Historical seats in league.js now run approachPair from roaming.js independently in both orders. Charge and slot-addressed bits carry forward. The approach has no pad reserve and uses a two-robot range. Encounter poses and filters restart. Current and constant trials remain fresh. diversity.js includes a 64-tick mixed discriminator. See experiments/selection.md and run node memory-audit.mjs for the reset comparison. Next isolate periodic clocks from genuine cue retention and test additional unseen seeds. Minimum power and omni wheels still converge by round 40.

## Range ecology

Read experiments/ecology.md for the matched 64-generation comparison. terrain.js defines range surfaces, lateral slip and damping. New encounters carry surface on each robot, including in saved events. Absence of surface preserves legacy replay physics. planRound refreshes it for living robots. Every fifth round disperse moves one newborn per range to a local nest. The dashboard retains legacy channels and adds responsive, delayed and interaction counts. temporal.js and history-control.js are diagnostic only. The latter reflects bearing on register writes in the offline audit. Keep these tests outside breeding. Existing saves resume under the new ecology.

## Endurance and causal replay

Read experiments/endurance.md for the five paired continuations. Use FROM and START_ROUND with sample-runs.mjs to resume a named set of checkpoints. Old events without field retain pre-update drive, sensing and pad behaviour. planRound stamps field=2 for continuous sensing or field=1 for pulsed sensing. Both use the same regulated drive. The optional pulsed Boolean is saved. Old checkpoints default to continuous sensing. Set PULSED=1 or 0 on sample-runs.mjs when continuing a historical checkpoint for an experiment. regulator.js solves the shared bus with limited winding current. In pulsed mode sampling.js gates optical inputs upstream of RC filtering. In roaming.js the live range uses floor.js and 5.5–11.5 initial units. The dry sibling approach still starts at 8–14 and receives neither pad nor tile energy. The finite floor stores reset each round. Their frame history is transient. The mobile replay panel calls replay-study.js for selected crossings only. Dark, mirror and clock controls intervene on writes after the current output is computed. Reset also stops timers. No control score enters evolution. Sampled distance and pivots use the preceding roam, so a newly born leader has no recorded movement yet.

At generation 128, continuous sensing plus the tile floor improved movement over the regulated uniform-supply pilot and reduced population-wide mechanical convergence relative to 59ae485. Sensor history helped less than in the old baseline. Do not infer reasoning from reset-only tests. Use field-memory.mjs to hold autonomous clocks intact. Local power extremes and poor optical transfer remain open problems. Raw endpoint summaries and reproducible comparisons are in experiments/endurance.md.
