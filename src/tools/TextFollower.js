export default class TextFollower {
  constructor(options = {}) {
    this.options = {
      text: '点击绘制',
      offsetX: 20,
      offsetY: -20,
      containerId: 'ft-canvas-layer',
      followTextId: 'follow-text',
      ...options
    };
    // 添加启用/禁用状态控制
    this.enabled = false;
  }

  init() {
    this.container = document.getElementById(this.options.containerId);
    this.element = document.getElementById(this.options.followTextId);
    this.setText(this.options.text);

    this.container.addEventListener('mousemove', (e) => {
      if (this.enabled) {
        this.show();
        this.updatePosition(e);
      }
    });
    this.container.addEventListener('mouseleave', () => {
      this.hide();
    });
  }

  // 添加启用/禁用方法
  enable() {
    this.enabled = true;
    this.show();
  }

  disable() {
    this.enabled = false;
    this.hide();
  }

  setText(text) {
    if (this.element) {
      this.element.textContent = text;
    }
  }

  getText() {
    if (!this.element) return;
    // eslint-disable-next-line consistent-return
    return this.element.textContent;
  }

  updatePosition(e) {
    const containerRect = this.container.getBoundingClientRect();
    const elementRect = this.element.getBoundingClientRect();

    let x = e.clientX;
    let y = e.clientY;

    x += this.options.offsetX;
    y += this.options.offsetY;

    const maxX = containerRect.width - elementRect.width;
    const maxY = containerRect.height - elementRect.height;

    x = Math.max(0, Math.min(x, maxX));
    y = Math.max(0, Math.min(y, maxY));

    this.element.style.left = `${x}px`;
    this.element.style.top = `${y}px`;
  }

  show() {
    if (this.element) {
      this.element.style.display = 'block';
    }
  }

  hide() {
    if (this.element) {
      this.element.style.display = 'none';
      this.element.style.left = '-999px'
      this.element.style.top = '-999px'
    }
  }
}
