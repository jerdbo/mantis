import EventEmitter from '../Utils/EventEmitter.class.js';
import ProgressTracker from '../Utils/ProgressTracker.class.js';

const STATE = {
  ASKING: 'asking',
  REVEALED: 'revealed',
};

export default class InsectInfoCard extends EventEmitter {
  constructor() {
    super();
    this.progressTracker = ProgressTracker.getInstance();
    this.visible = false;
    this.state = STATE.ASKING;
    this.currentData = null;

    this.injectStyles();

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
      width: min(440px, 90vw);
      max-height: 88vh;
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
      height: 200px;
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
      margin-bottom: 16px;
    `;
    body.appendChild(this.sciName);

    this.questionBox = document.createElement('div');
    this.questionBox.style.cssText = 'margin-bottom: 14px;';
    body.appendChild(this.questionBox);

    this.stem = document.createElement('div');
    this.stem.style.cssText = `
      font-size: 15px;
      line-height: 1.55;
      margin-bottom: 10px;
      color: #2a2722;
      font-weight: 500;
    `;
    this.questionBox.appendChild(this.stem);

    this.optionsList = document.createElement('div');
    this.optionsList.style.cssText = 'display: flex; flex-direction: column; gap: 8px;';
    this.questionBox.appendChild(this.optionsList);

    this.optionButtons = [];
    for (let i = 0; i < 4; i++) {
      const btn = document.createElement('button');
      btn.dataset.idx = String(i);
      btn.style.cssText = `
        text-align: left;
        padding: 10px 14px;
        border: 1.5px solid #d9d3c2;
        background: #fff;
        color: #2a2722;
        font-family: inherit;
        font-size: 14px;
        border-radius: 8px;
        cursor: pointer;
        transition: background 0.12s, border-color 0.12s, transform 0.12s;
      `;
      btn.addEventListener('click', () => this.handleOptionClick(i));
      btn.addEventListener('mouseenter', () => {
        if (!btn.classList.contains('answered')) btn.style.background = '#f5f0df';
      });
      btn.addEventListener('mouseleave', () => {
        if (!btn.classList.contains('answered')) btn.style.background = '#fff';
      });
      this.optionsList.appendChild(btn);
      this.optionButtons.push(btn);
    }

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
      display: none;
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
      display: none;
    `;
    this.closeBtn.addEventListener('click', () => this.handleClose());
    body.appendChild(this.closeBtn);

    this.backdrop.appendChild(this.card);
    this.appendToBody(this.backdrop);
  }

  injectStyles() {
    if (document.getElementById('insect-card-styles')) return;
    const style = document.createElement('style');
    style.id = 'insect-card-styles';
    style.textContent = `
      @keyframes insect-card-shake {
        0%, 100% { transform: translateX(0); }
        20% { transform: translateX(-4px); }
        40% { transform: translateX(4px); }
        60% { transform: translateX(-3px); }
        80% { transform: translateX(2px); }
      }
      .insect-card-wrong {
        background: #ffe6e6 !important;
        border-color: #ff6b6b !important;
        color: #aa1f1f !important;
        animation: insect-card-shake 0.32s ease-out;
      }
      .insect-card-correct {
        background: #e6f7e8 !important;
        border-color: #4caf50 !important;
        color: #1b5e20 !important;
      }
    `;
    document.head.appendChild(style);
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
    this.currentData = insectData;

    this.image.src = insectData.image || '';
    this.image.alt = insectData.name || '';
    this.name.textContent = insectData.name || '';
    this.sciName.textContent = insectData.nameScientific || '';

    const alreadyUnlocked = this.progressTracker.isUnlocked(insectData.id);
    const q = insectData.question;
    const validQuestion =
      q && Array.isArray(q.options) && q.options.length === 4 &&
      Number.isInteger(q.correctIndex);

    if (alreadyUnlocked || !validQuestion) {
      if (q && !validQuestion) console.warn('[InsectInfoCard] invalid question schema, falling back to reveal', insectData.id);
      this.enterRevealed();
    } else {
      this.enterAsking(q);
    }

    this.visible = true;
    this.backdrop.style.pointerEvents = 'auto';
    requestAnimationFrame(() => {
      this.backdrop.style.opacity = '1';
      this.card.style.transform = 'translateY(0) scale(1)';
    });
  }

  enterAsking(question) {
    this.state = STATE.ASKING;
    this.questionBox.style.display = 'block';
    this.stem.textContent = question.stem;
    this.funFactBox.style.display = 'none';
    this.closeBtn.style.display = 'none';
    this.optionsList.style.pointerEvents = 'auto';

    for (let i = 0; i < 4; i++) {
      const btn = this.optionButtons[i];
      btn.textContent = question.options[i];
      btn.classList.remove('insect-card-wrong', 'insect-card-correct', 'answered');
      btn.style.background = '#fff';
      btn.style.borderColor = '#d9d3c2';
      btn.style.color = '#2a2722';
    }
  }

  enterRevealed() {
    this.state = STATE.REVEALED;
    this.optionsList.style.pointerEvents = 'none';
    this.funFactBox.innerHTML =
      '<strong>趣闻：</strong>' + (this.currentData.funFact || '');
    this.funFactBox.style.display = 'block';
    this.closeBtn.style.display = 'block';

    if (!this.currentData.question) {
      this.questionBox.style.display = 'none';
    }
  }

  handleOptionClick(idx) {
    if (this.state !== STATE.ASKING) return;
    const q = this.currentData?.question;
    if (!q) return;
    const btn = this.optionButtons[idx];
    if (btn.classList.contains('answered')) return;

    if (idx === q.correctIndex) {
      btn.classList.add('insect-card-correct', 'answered');
      this.progressTracker.markUnlocked(this.currentData.id);
      this.enterRevealed();
    } else {
      btn.classList.add('insect-card-wrong', 'answered');
    }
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
