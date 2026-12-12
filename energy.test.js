import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PAD_RATE, PAD_EFFICIENCY, PAD_RADIUS, PAD_RESERVE, transferEnergy } from './energy.js';
import { inputs } from './logic.js';
import { fight, init } from './sim.js';

const robot = { x: 0, y: 0, battery: 5, capacity: 12, wear: 0 };
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9);

test('the transfer ceiling is shared equally regardless of robot order', () => {
  const first = { ...robot, x: PAD_RADIUS };
  const second = { ...robot, y: -PAD_RADIUS };
  const transfer = transferEnergy(PAD_RESERVE, 1, [first, second]);
  assert.deepEqual(transfer, transferEnergy(PAD_RESERVE, 1, [second, first]));
  close(transfer.reserve, PAD_RESERVE - PAD_RATE);
  transfer.received.forEach((amount) => close(amount, PAD_RATE / 2 * PAD_EFFICIENCY));
});

test('charging respects battery headroom and excludes disabled or distant robots', () => {
  const transfer = transferEnergy(PAD_RESERVE, 1, [
    { ...robot, battery: 11.9 },
    { ...robot, battery: 0 },
    { ...robot, wear: 1 },
    { ...robot, x: PAD_RADIUS + 0.001 },
  ]);
  close(transfer.received[0], 0.1);
  assert.deepEqual(transfer.received.slice(1), [0, 0, 0]);
  close(transfer.reserve, PAD_RESERVE - 0.1 / PAD_EFFICIENCY);
});

test('the final transfer draws only the remaining reserve', () => {
  const transfer = transferEnergy(0.125, 1, [robot, robot]);
  assert.equal(transfer.reserve, 0);
  close(transfer.received[0], 0.0625 * PAD_EFFICIENCY);
  assert.equal(transfer.received[1], transfer.received[0]);
  assert.deepEqual(transferEnergy(transfer.reserve, 1, [robot]), { reserve: 0, received: [0] });
});

test('a bout conserves battery and reserve energy and records pad depletion', async () => {
  await init();
  const drive = {
    capacity: 1.5, insulation: 1.5, armour: 1, mass: 1, power: 1.5, grip: 1,
    gates: Array.from({ length: 16 }, () => ({ op: 'BUF', a: inputs.indexOf('true'), b: 0 })),
  };
  const { frames, stats, reserve } = fight(drive, drive, () => 0.5, true);
  assert.equal(frames[0][0].reserve, 1);
  assert.equal(reserve, 0);
  assert.ok(frames.some((pair) => pair.every((robot) => robot.charging)));
  let previousReserve = 1;
  for (const [first, second] of frames) {
    assert.equal(first.reserve, second.reserve);
    assert.ok(first.reserve >= 0 && first.reserve <= previousReserve);
    previousReserve = first.reserve;
  }
  assert.equal(frames.at(-1)[0].reserve, 0);
  assert.ok(frames.at(-1).every((robot) => !robot.charging));
  close(stats[0].received, stats[1].received);
  close(stats[0].received + stats[1].received, (PAD_RESERVE - reserve) * PAD_EFFICIENCY);
  for (const stat of stats) {
    close(stat.energy * drive.capacity * 12 + stat.used, drive.capacity * 12 + stat.received);
  }
});
