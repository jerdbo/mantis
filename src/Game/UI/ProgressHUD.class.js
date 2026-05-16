import ProgressTracker from '../Utils/ProgressTracker.class.js';

export default class ProgressHUD {
  constructor(getSpotIds) {
    this.getSpotIds = getSpotIds;
    this.progressTracker = ProgressTracker.getInstance();

    this.root = document.createElement('div');
    this.root.style.cssText = `
      position: fixed;
      top: 18px;
      left: 18px;
      padding: 8px 14px;
      background: rgba(0, 0, 0, 0.55);
      color: #fff;
      font-size: 13px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      border-radius: 8px;
      z-index: 1500;
      pointer-events: none;
      letter-spacing: 0.5px;
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      gap: 8px;
      transform: scale(1);
      transition: transform 0.18s ease-out;
    `;

    const icon = document.createElement('span');
    icon.textContent = '📚';
    icon.style.cssText = 'font-size: 15px;';
    this.root.appendChild(icon);

    const label = document.createElement('span');
    label.textContent = '已解锁';
    label.style.cssText = 'opacity: 0.85;';
    this.root.appendChild(label);

    this.countEl = document.createElement('span');
    this.countEl.style.cssText = 'font-weight: 600; font-variant-numeric: tabular-nums;';
    this.root.appendChild(this.countEl);

    this.appendToBody(this.root);

    this._onChanged = () => this.render(true);
    this.progressTracker.on('changed', this._onChanged);

    this.render(false);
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

  render(pulse) {
    const ids = this.getSpotIds() || [];
    const total = ids.length;
    let unlocked = 0;
    for (const id of ids) {
      if (this.progressTracker.isUnlocked(id)) unlocked++;
    }
    this.countEl.textContent = `${unlocked} / ${total}`;

    if (pulse) {
      this.root.style.transform = 'scale(1.08)';
      setTimeout(() => {
        this.root.style.transform = 'scale(1)';
      }, 180);
    }
  }

  dispose() {
    this.progressTracker.off('changed');
    this.root.remove();
  }
}
