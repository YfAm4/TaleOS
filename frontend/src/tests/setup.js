import { vi } from 'vitest';

// Mock @3d-dice/dice-box because jsdom does not support WebGL/Canvas 3D.
vi.mock('@3d-dice/dice-box', () => {
  return {
    default: class MockDiceBox {
      constructor(container, options) {
        this.container = container;
        this.options = options;
      }
      init() {
        return Promise.resolve(this);
      }
      roll() {
        return Promise.resolve([]);
      }
    }
  };
});

// Mock browser WebSocket
globalThis.WebSocket = class MockWebSocket {
  constructor(url) {
    this.url = url;
    setTimeout(() => {
      if (this.onopen) this.onopen();
    }, 10);
  }
  send() {}
  close() {}
};
