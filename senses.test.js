import test from 'node:test';
import assert from 'node:assert/strict';
import { padSensors } from './senses.js';

for (const mode of ['optical', 'magnetic']) {
  test(mode + ' detects the pad, loses it at range and mirrors across the chassis', () => {
    const sample = (x, y) => padSensors(mode, x, y);
    assert.equal(sample(0, 0).near, true);
    const distant = sample(8, 0);
    assert.deepEqual([distant.left, distant.right, distant.near], [false, false, false]);
    assert.ok(distant.watts > 0);
    const left = sample(0, 2);
    const right = sample(0, -2);
    assert.equal(left.left, true);
    assert.equal(left.right, false);
    assert.equal(right.left, false);
    assert.equal(right.right, true);
  });
}

test('magnetic pickups alias front and back while optical receivers have a blind rear', () => {
  assert.deepEqual(padSensors('magnetic', -1, 0), padSensors('magnetic', 1, 0));
  const rear = padSensors('optical', -1, 0);
  assert.deepEqual([rear.left, rear.right, rear.near], [false, false, false]);
});

test('depleted reserve extinguishes the magnetic field while the optical marker stays visible', () => {
  const empty = padSensors('magnetic', 0, 0, 0);
  assert.deepEqual([empty.left, empty.right, empty.near], [false, false, false]);
  assert.ok(empty.watts > 0);
  assert.equal(padSensors('optical', 0, 0, 0).near, true);
});
