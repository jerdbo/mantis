import EventEmitter from './EventEmitter.class';

const TARGET_FPS = 30;
const TARGET_FRAME_MS = 1000 / TARGET_FPS;

export default class Time extends EventEmitter {
  #rafId = null;

  constructor() {
    super();

    this.start = performance.now();
    this.current = this.start;
    this.elapsedTime = 0;
    this.delta = 0;
    this.accumulator = 0;

    this.#rafId = window.requestAnimationFrame(() => {
      this.animate();
    });
  }

  animate() {
    const currentTime = performance.now();
    const rawDelta = currentTime - this.current;
    this.current = currentTime;
    this.accumulator += rawDelta;

    if (this.accumulator >= TARGET_FRAME_MS) {
      this.delta = Math.min(this.accumulator / 1000, 0.1);
      this.elapsedTime = (currentTime - this.start) / 1000;
      this.trigger('animate');
      this.accumulator = this.accumulator % TARGET_FRAME_MS;
    }

    this.#rafId = window.requestAnimationFrame(() => {
      this.animate();
    });
  }

  dispose() {
    if (this.#rafId) {
      window.cancelAnimationFrame(this.#rafId);
      this.#rafId = null;
    }
  }
}
