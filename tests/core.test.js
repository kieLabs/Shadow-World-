import test from 'node:test';
import assert from 'node:assert/strict';
import { aabbOverlap, approach, clamp, getResumePoint, makeSaveData, steamVentOverlap } from '../js/core.js';

test('clamp keeps values inside inclusive bounds', () => {
  assert.equal(clamp(-2, 0, 10), 0);
  assert.equal(clamp(12, 0, 10), 10);
  assert.equal(clamp(5, 0, 10), 5);
});

test('approach moves toward target without overshooting', () => {
  assert.equal(approach(0, 10, 4), 4);
  assert.equal(approach(9, 10, 4), 10);
  assert.equal(approach(10, 0, 3), 7);
});

test('AABB collision requires positive area of intersection', () => {
  assert.equal(aabbOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 9, w: 5, h: 5 }), true);
  assert.equal(aabbOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 5, h: 5 }), false);
});

test('save data is normalized and cannot contain invalid checkpoint values', () => {
  assert.deepEqual(makeSaveData({ checkpoint: 5000, unlockedLevel: 5000, bestProgress: -2 }), {
    version: 4, checkpoint: 40, checkpointX: 80, unlockedLevel: 40, bestProgress: 0, soundOn: true, completed: false
  });
  assert.equal(makeSaveData({ checkpoint: Number.NaN }).checkpoint, 1);
});

test('save data preserves a safe in-level checkpoint position', () => {
  const saved = makeSaveData({ checkpoint: 9, unlockedLevel: 9, checkpointX: 4820 });
  assert.equal(saved.checkpointX, 4820);
  assert.equal(makeSaveData({ checkpoint: 9 }).checkpointX, 80);
});

test('resume continues from the saved checkpoint unless the chapter was cleared', () => {
  assert.deepEqual(getResumePoint({ checkpoint: 9, unlockedLevel: 9, checkpointX: 4820 }), { level: 9, x: 4820 });
  assert.deepEqual(getResumePoint({ checkpoint: 9, unlockedLevel: 10, checkpointX: 4820 }), { level: 10, x: 80 });
});

test('a steam burst harms a standing player but a crouched player can pass underneath', () => {
  const vent = { x: 100, w: 44, active: true };
  const standingBounds = { x: 108, y: 406, w: 17, h: 53 };
  assert.equal(steamVentOverlap(standingBounds, vent, 460, false), true);
  assert.equal(steamVentOverlap(standingBounds, vent, 460, true), false);
  assert.equal(steamVentOverlap(standingBounds, { ...vent, active: false }, 460, false), false);
});
