export default class FadeOverlay {
  constructor() {
    this.root = document.createElement('div');
    this.root.style.cssText = `
      position: fixed;
      inset: 0;
      background: #000;
      opacity: 0;
      pointer-events: none;
      z-index: 3000;
      transition: opacity 0.2s ease-in-out;
    `;
    this.appendToBody(this.root);
  }

  appendToBody(element) {
    if (document.body) {
      document.body.appendChild(element);
    } else {
      document.addEventListener(
        'DOMContentLoaded',
        () => document.body.appendChild(element),
        { once: true }
      );
    }
  }

  fadeIn(durationMs = 200, onComplete) {
    this.root.style.transition = `opacity ${durationMs}ms ease-in-out`;
    requestAnimationFrame(() => {
      this.root.style.opacity = '1';
    });
    if (typeof onComplete === 'function') {
      setTimeout(onComplete, durationMs);
    }
  }

  fadeOut(durationMs = 200, onComplete) {
    this.root.style.transition = `opacity ${durationMs}ms ease-in-out`;
    requestAnimationFrame(() => {
      this.root.style.opacity = '0';
    });
    if (typeof onComplete === 'function') {
      setTimeout(onComplete, durationMs);
    }
  }

  dispose() {
    this.root.remove();
  }
}
