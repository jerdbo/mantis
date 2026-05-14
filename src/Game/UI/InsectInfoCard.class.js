import EventEmitter from '../Utils/EventEmitter.class.js';

export default class InsectInfoCard extends EventEmitter {
  constructor() {
    super();
    this.visible = false;

    this.backdrop = document.createElement('div');
    this.backdrop.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.55);
      z-index: 2000;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.22s ease-out;
      backdrop-filter: blur(4px);
    `;

    this.card = document.createElement('div');
    this.card.style.cssText = `
      width: min(420px, 88vw);
      max-height: 86vh;
      overflow-y: auto;
      background: #fefcf6;
      color: #2a2722;
      border-radius: 14px;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      box-shadow: 0 22px 60px rgba(0, 0, 0, 0.45);
      transform: translateY(8px) scale(0.97);
      transition: transform 0.24s ease-out;
    `;

    this.image = document.createElement('img');
    this.image.style.cssText = `
      width: 100%;
      height: 220px;
      object-fit: cover;
      display: block;
      border-radius: 14px 14px 0 0;
      background: #ddd;
    `;
    this.card.appendChild(this.image);

    const body = document.createElement('div');
    body.style.cssText = 'padding: 20px 22px 16px;';
    this.card.appendChild(body);

    this.name = document.createElement('h2');
    this.name.style.cssText = 'margin: 0 0 4px; font-size: 22px; font-weight: 600;';
    body.appendChild(this.name);

    this.sciName = document.createElement('div');
    this.sciName.style.cssText = `
      font-style: italic;
      color: #888;
      font-size: 13px;
      margin-bottom: 14px;
    `;
    body.appendChild(this.sciName);

    this.description = document.createElement('p');
    this.description.style.cssText = `
      margin: 0 0 14px;
      font-size: 14px;
      line-height: 1.55;
      color: #4a4640;
    `;
    body.appendChild(this.description);

    this.funFactBox = document.createElement('div');
    this.funFactBox.style.cssText = `
      background: #fff5d9;
      border-left: 3px solid #f4b73f;
      padding: 10px 14px;
      border-radius: 6px;
      font-size: 13px;
      line-height: 1.55;
      color: #5b4a1f;
      margin-bottom: 16px;
    `;
    body.appendChild(this.funFactBox);

    this.closeBtn = document.createElement('button');
    this.closeBtn.textContent = '关闭 (ESC)';
    this.closeBtn.style.cssText = `
      width: 100%;
      padding: 10px;
      border: none;
      background: #2a2722;
      color: #fefcf6;
      font-family: inherit;
      font-size: 14px;
      border-radius: 8px;
      cursor: pointer;
      letter-spacing: 1px;
    `;
    this.closeBtn.addEventListener('click', () => this.handleClose());
    body.appendChild(this.closeBtn);

    this.backdrop.appendChild(this.card);
    this.appendToBody(this.backdrop);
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

  show(insectData) {
    if (!insectData) return;
    this.image.src = insectData.image || '';
    this.image.alt = insectData.name || '';
    this.name.textContent = insectData.name || '';
    this.sciName.textContent = insectData.nameScientific || '';
    this.description.textContent = insectData.description || '';
    this.funFactBox.innerHTML =
      '<strong>趣闻：</strong>' + (insectData.funFact || '');

    this.visible = true;
    this.backdrop.style.pointerEvents = 'auto';
    requestAnimationFrame(() => {
      this.backdrop.style.opacity = '1';
      this.card.style.transform = 'translateY(0) scale(1)';
    });
  }

  hide() {
    if (!this.visible) return;
    this.visible = false;
    this.backdrop.style.opacity = '0';
    this.backdrop.style.pointerEvents = 'none';
    this.card.style.transform = 'translateY(8px) scale(0.97)';
  }

  handleClose() {
    this.hide();
    this.trigger('close');
  }

  dispose() {
    this.backdrop.remove();
  }
}
