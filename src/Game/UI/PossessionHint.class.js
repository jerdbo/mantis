export default class PossessionHint {
  constructor() {
    this.tooltip = document.createElement('div');
    this.tooltip.style.cssText = `
      position: fixed;
      pointer-events: none;
      padding: 6px 12px;
      background: rgba(0, 0, 0, 0.72);
      color: #fff;
      font-size: 13px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      border-radius: 6px;
      z-index: 1000;
      transform: translate(14px, 14px);
      opacity: 0;
      transition: opacity 0.15s ease-out;
      letter-spacing: 0.5px;
    `;
    this.tooltip.textContent = '点击附身';
    this.appendToBody(this.tooltip);

    this.exitBanner = document.createElement('div');
    this.exitBanner.style.cssText = `
      position: fixed;
      bottom: 28px;
      right: 28px;
      padding: 10px 18px;
      background: rgba(0, 0, 0, 0.72);
      color: #fff;
      font-size: 14px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      border-radius: 8px;
      z-index: 1000;
      opacity: 0;
      transition: opacity 0.3s ease-out;
      pointer-events: none;
      backdrop-filter: blur(6px);
    `;
    this.exitBanner.innerHTML =
      '按 <kbd style="background:rgba(255,255,255,0.18);padding:2px 6px;border-radius:4px;font-family:inherit;">ESC</kbd> 退出附身';
    this.appendToBody(this.exitBanner);
  }

  appendToBody(element) {
    if (document.body) {
      document.body.appendChild(element);
    } else {
      document.addEventListener('DOMContentLoaded', () => {
        document.body.appendChild(element);
      });
    }
  }

  showHoverTooltip(clientX, clientY) {
    this.tooltip.style.left = `${clientX}px`;
    this.tooltip.style.top = `${clientY}px`;
    this.tooltip.style.opacity = '1';
  }

  hideHoverTooltip() {
    this.tooltip.style.opacity = '0';
  }

  showExitBanner() {
    this.exitBanner.style.opacity = '1';
  }

  hideExitBanner() {
    this.exitBanner.style.opacity = '0';
  }

  dispose() {
    this.tooltip.remove();
    this.exitBanner.remove();
  }
}
