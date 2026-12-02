export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function approach(value, target, amount) {
  if (value < target) return Math.min(value + amount, target);
  if (value > target) return Math.max(value - amount, target);
  return target;
}

export function aabbOverlap(a, b) {
  return a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y;
}

export function makeSaveData(data = {}) {
  const checkpoint = Number.isFinite(data.checkpoint) ? clamp(data.checkpoint, 1, 40) : 1;
  const rawCheckpointX = Number(data.checkpointX);
  const checkpointX = Number.isFinite(rawCheckpointX) ? clamp(rawCheckpointX, 80, 16000) : 80;
  return {
    version: 4,
    checkpoint,
    checkpointX,
    unlockedLevel: clamp(Number(data.unlockedLevel) || checkpoint, 1, 40),
    bestProgress: clamp(Number(data.bestProgress) || 0, 0, 100),
    soundOn: data.soundOn !== false,
    completed: data.completed === true
  };
}

/** Resolve the continue location without replaying a chapter that was just cleared. */
export function getResumePoint(data = {}) {
  const save = makeSaveData(data);
  const chapterCleared = save.checkpoint < save.unlockedLevel;
  return {
    level: chapterCleared ? save.unlockedLevel : save.checkpoint,
    x: chapterCleared ? 80 : save.checkpointX
  };
}

/** Steam bursts only hurt a standing player who overlaps the hot plume zone. */
export function steamVentOverlap(playerBounds, vent, floorY, crouching = false) {
  if (!vent?.active || crouching) return false;
  return aabbOverlap(playerBounds, {
    x: vent.x + 6,
    y: floorY - 96,
    w: vent.w - 12,
    h: 58
  });
}
