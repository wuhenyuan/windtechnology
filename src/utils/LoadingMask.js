class LoadingMask {
  constructor(options = {}) {
    const bgStr = window.localStorage.getItem('feng_feng_feng_token') ? 'rgba(0, 0, 0, 1)' : 'rgba(0, 0, 0, 0.3)';
    // Default options
    this.options = {
      background: options.background || bgStr,
      zIndex: options.zIndex || 9999,
      type: options.type || 'map', // 'normal' or 'map'
      progress: options.progress || 0,
      videoSrc: options.videoSrc || './components/media/loading-mask-scene.7b605fb8.webm', // Update with actual path
      loadingIcon: options.loadingIcon || './mcity/image/loading/loading.png', // Update with actual path
      progressBottomImg: options.progressBottomImg || './mcity/image/loading/progress-bottom.png', // Update with actual path
      progressImg: options.progressImg || './mcity/image/loading/progress.png', // Update with actual path
    };

    this.visible = false;
    this.container = null;
    this.debounceTimer = null;

    // Initialize the loading mask
    this.init();
  }

  init() {
    // Create the main container
    this.container = document.createElement('div');
    this.container.className = 'loading-mask';
    this.container.id = 'funcityBI-loading-mask';
    this.container.style.display = 'none';
    this.container.style.background = this.options.background;
    this.container.style.zIndex = this.options.zIndex;
    this.container.setAttribute('data-progress', this.options.progress);

    // Append styles to the document
    this.appendStyles();

    // Render content based on type
    this.renderContent();

    // Append to body
    document.body.appendChild(this.container);
  }

  renderContent() {
    this.container.innerHTML = ''; // Clear existing content

    if (this.options.type === 'map') {
      // Map type with video and progress bar
      const scene = document.createElement('div');
      scene.className = 'loading-mask-scene';
      scene.style.background = 'rgba(0, 0, 0, 0.6)';

      const detail = document.createElement('div');
      detail.className = 'loading-mask-scene-detail flex flex-center flex-column';
      detail.style.position = 'fixed';
      detail.style.top = '50%';
      detail.style.left = '50%';
      detail.style.transform = 'translate(-50%, -50%)';

      const video = document.createElement('video');
      video.src = this.options.videoSrc;
      video.autoplay = true;
      video.loop = true;
      video.muted = true;
      video.style.width = '200px';
      video.style.height = '200px';

      const progressContainer = document.createElement('div');
      progressContainer.className = 'loading-progress';

      const progressInner = document.createElement('div');
      progressInner.className = 'loading-progress-inner';
      progressInner.style.width = '176px';
      progressInner.style.height = '16px';
      progressInner.style.borderRadius = '8px';
      progressInner.style.backgroundImage = `url('${this.options.progressBottomImg}')`;
      progressInner.style.backgroundRepeat = 'no-repeat';
      progressInner.style.backgroundPosition = 'center';
      progressInner.style.overflow = 'hidden';

      const progressBox = document.createElement('div');
      progressBox.className = 'loading-progress-box';
      progressBox.style.width = '168px';
      progressBox.style.height = '8px';
      progressBox.style.borderRadius = '8px';
      progressBox.style.overflow = 'hidden';
      progressBox.style.margin = '4px';

      const progressDetail = document.createElement('div');
      progressDetail.className = 'loading-progress-detail';
      progressDetail.style.width = '100%';
      progressDetail.style.height = '100%';
      progressDetail.style.backgroundImage = `url('${this.options.progressImg}')`;
      progressDetail.style.backgroundRepeat = 'no-repeat';
      progressDetail.style.backgroundPosition = 'center';
      progressDetail.style.transformOrigin = 'right';
      progressDetail.style.transform = `translate(${-160 + 160 * this.options.progress}px)`;

      progressBox.appendChild(progressDetail);
      progressInner.appendChild(progressBox);
      progressContainer.appendChild(progressInner);
      detail.appendChild(video);
      detail.appendChild(progressContainer);
      scene.appendChild(detail);
      this.container.appendChild(scene);
    } else {
      // Normal type with loading icon
      const inner = document.createElement('div');
      inner.className = 'loading-mask-inner';
      inner.style.width = '100%';
      inner.style.height = '100%';
      inner.style.backgroundImage = `url('${this.options.loadingIcon}')`;
      inner.style.backgroundSize = '40px 40px';
      inner.style.backgroundRepeat = 'no-repeat';
      inner.style.backgroundPosition = 'center';
      this.container.appendChild(inner);
    }
  }

  appendStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .loading-mask {
        width: 100%;
        height: 100%;
        font-size: 16px;
        color: #642cff;
        position: fixed;
        top: 0;
        left: 0;
        display: flex;
        justify-content: center;
        align-items: center;
        transition: opacity 0.3s;
      }
      .loading-mask.animation-enter,
      .loading-mask.animation-leave-to {
        opacity: 0;
      }
      .loading-mask.animation-enter-active,
      .loading-mask.animation-leave-active {
        transition: opacity 0.3s;
      }
      .loading-mask-inner {
        text-align: center;
      }
      .loading-mask-scene {
        width: 100%;
        height: 100%;
      }
      .flex {
        display: flex;
      }
      .flex-center {
        justify-content: center;
        align-items: center;
      }
      .flex-column {
        flex-direction: column;
      }
      @keyframes rotating {
        0% {
          transform: rotateZ(0);
        }
        100% {
          transform: rotateZ(360deg);
        }
      }
    `;
    document.head.appendChild(style);
  }

  show() {
    if (!this.visible) {
      this.visible = true;
      this.container.style.display = 'flex';
      this.container.classList.add('animation-enter-active');
      setTimeout(() => {
        this.container.classList.remove('animation-enter-active');
      }, 300);
    }
  }

  hide() {
    if (this.visible) {
      this.container.classList.add('animation-leave-active');
      setTimeout(() => {
        this.visible = false;
        this.container.style.display = 'none';
        this.container.classList.remove('animation-leave-active');
      }, 300);
    }
  }

  setProgress(value) {
    if (value < 0 || value > 1) {
      console.warn('Progress value should be between 0 and 1');
      return;
    }
    this.options.progress = value;
    this.container.setAttribute('data-progress', value);
    if (this.options.type === 'map') {
      const progressDetail = this.container.querySelector('.loading-progress-detail');
      if (progressDetail) {
        progressDetail.style.transform = `translate(${-160 + 160 * value}px)`;
      }
      if (value >= 1) {
        this.debounceHide();
      }
    }
  }

  debounceHide() {
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.hide();
    }, 500);
  }

  setType(type) {
    if (['normal', 'map'].includes(type)) {
      this.options.type = type;
      this.renderContent();
    } else {
      console.warn('Invalid type. Use "normal" or "map".');
    }
  }

  setBackground(background) {
    this.options.background = background;
    this.container.style.background = background;
  }

  setZIndex(zIndex) {
    this.options.zIndex = zIndex;
    this.container.style.zIndex = zIndex;
  }

  destroy() {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
    clearTimeout(this.debounceTimer);
  }
}

export default LoadingMask;