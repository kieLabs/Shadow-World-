import test from 'node:test';
import assert from 'node:assert/strict';

class FakeElement {
  constructor(id = '') {
    this.id = id;
    this.textContent = '';
    this.innerHTML = '';
    this.disabled = false;
    this.style = {};
    this.dataset = {};
    this.handlers = new Map();
    this.classes = new Set();
    this.classList = {
      add: name => this.classes.add(name),
      remove: name => this.classes.delete(name),
      contains: name => this.classes.has(name),
      toggle: (name, force) => {
        const shouldAdd = force === undefined ? !this.classes.has(name) : Boolean(force);
        if (shouldAdd) this.classes.add(name); else this.classes.delete(name);
        return shouldAdd;
      }
    };
  }
  addEventListener(type, handler) {
    const handlers = this.handlers.get(type) || [];
    handlers.push(handler);
    this.handlers.set(type, handlers);
  }
  dispatch(type, event = {}) {
    for (const handler of this.handlers.get(type) || []) handler({ preventDefault() {}, ...event });
  }
  click() { this.dispatch('click'); }
  querySelector() { return new FakeElement(); }
  setPointerCapture() {}
  getBoundingClientRect() { return { width: 960, height: 540 }; }
}

function makeCanvas(drawCalls) {
  const gradient = { addColorStop() {} };
  const context = new Proxy({}, {
    get(target, key) {
      if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => gradient;
      if (key in target) return target[key];
      return (...args) => { drawCalls.push([key, ...args]); };
    },
    set(target, key, value) { target[key] = value; return true; }
  });
  const canvas = new FakeElement('gameCanvas');
  canvas.width = 960;
  canvas.height = 540;
  canvas.getContext = () => context;
  return canvas;
}

test('clicking New Journey starts play and paints the canvas on the next frame', async () => {
  const original = {
    window: globalThis.window,
    document: globalThis.document,
    screen: globalThis.screen,
    localStorage: globalThis.localStorage,
    requestAnimationFrame: globalThis.requestAnimationFrame
  };
  const ids = ['menuScreen','pauseScreen','deathScreen','completeScreen','continueBtn','startBtn','restartBtn','nextLevelBtn','resumeBtn','retryBtn','soundBtn','soundMenuBtn','pauseBtn','resetBtn','objectiveText','levelNumber','worldName','progressFill','progressLabel','footerChapter','touchControls','touchPauseBtn','controlHint','runtimeError','reloadGameBtn'];
  const elements = Object.fromEntries(ids.map(id => [id, new FakeElement(id)]));
  elements.menuScreen.classList.add('visible');
  const drawCalls = [];
  const canvas = makeCanvas(drawCalls);
  const frameQueue = [];
  const storage = new Map();
  globalThis.window = { devicePixelRatio: 1, addEventListener() {}, location: { reload() {} } };
  globalThis.screen = { orientation: { lock: async () => {} } };
  globalThis.localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
  };
  globalThis.requestAnimationFrame = callback => frameQueue.push(callback);
  globalThis.document = {
    hidden: false,
    fullscreenElement: null,
    documentElement: { requestFullscreen: async () => {} },
    querySelector(selector) {
      if (selector === '#gameCanvas') return canvas;
      return elements[selector.replace(/^#/, '')] || null;
    },
    querySelectorAll: () => [],
    addEventListener() {}
  };

  try {
    await import(`../js/main.js?smoke=${Date.now()}`);
    assert.equal(frameQueue.length, 1, 'the render loop should start on page load');
    elements.startBtn.click();
    assert.equal(elements.menuScreen.classList.contains('visible'), false, 'the menu should close');
    assert.equal(elements.touchControls.classList.contains('active'), true, 'mobile controls should appear');
    frameQueue.shift()(16);
    assert.ok(drawCalls.filter(call => call[0] === 'fillRect').length > 0, 'the renderer should paint visible scene geometry');
    assert.equal(elements.runtimeError.classList.contains('visible'), false, 'no runtime graphics error should be raised');
  } finally {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});
