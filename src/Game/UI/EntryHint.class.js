export default class EntryHint {
  constructor() {
    this.root = document.createElement('div');
    this.root.style.cssText = `
      position: fixed;
      left: 50%;
      bottom: 18%;
      transform: translateX(-50%);
      padding: 10px 18px;
      background: rgba(0, 0, 0, 0.72);
      color: #fff;
      font-size: 14px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      border-radius: 8px;
      z-index: 1500;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.18s ease-out;
      letter-spacing: 0.5px;
      backdrop-filter: blur(6px);
    `;
    this.root.innerHTML =
      '按 <kbd style="background:rgba(255,255,255,0.18);padding:2px 6px;border-radius:4px;font-family:inherit;">E</kbd> 进入 <span class="house-name"></span>';

    this.nameEl = this.root.querySelector('.house-name');

    this.appendToBody(this.root);
    this.visible = false;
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

  show(houseName) {
    this.nameEl.textContent = houseName || '';
    if (this.visible) return;
    this.visible = true;
    this.root.style.opacity = '1';
  }

  hide() {
    if (!this.visible) return;
    this.visible = false;
    this.root.style.opacity = '0';
  }

  dispose() {
    this.root.remove();
  }
}
