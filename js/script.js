/* ==========================================================================
   CORPSBEILLE — JavaScript Vanilla
   Interactions, Web Share API, Clipboard API, Notifications
   ========================================================================== */

(function() {
  'use strict';

  // ==========================================================================
  // Configuration & Constants
  // ==========================================================================
  const CONFIG = {
    toastDuration: 3000,
    shareData: {
      title: 'CORPSBEILLE',
      text: 'Retrouvez CORPSBEILLE sur toutes ses plateformes et découvrez son univers musical.',
      url: window.location.href
    },
    copyText: 'Lien copié dans le presse-papiers !',
    copyErrorText: 'Impossible de copier le lien. Veuillez le copier manuellement.',
    shareErrorText: 'Partage non disponible sur ce navigateur.',
    shareSuccessText: 'Partage effectué avec succès !'
  };

  // ==========================================================================
  // DOM Elements Cache
  // ==========================================================================
  const elements = {
    shareBtn: null,
    copyBtn: null,
    letterBtn: null,
    letterModal: null,
    modalClose: null,
    modalImage: null,
    downloadBtn: null,
    toastContainer: null,
    platformBtns: null
  };

  // ==========================================================================
  // Utility Functions
  // ==========================================================================

  /**
   * Safely query selector with fallback
   */
  function $(selector, context = document) {
    return context.querySelector(selector);
  }

  /**
   * Create element with attributes
   */
  function createElement(tag, attributes = {}, children = []) {
    const el = document.createElement(tag);
    Object.entries(attributes).forEach(([key, value]) => {
      if (key === 'class') {
        el.className = value;
      } else if (key === 'dataset') {
        Object.entries(value).forEach(([k, v]) => el.dataset[k] = v);
      } else if (key.startsWith('on') && typeof value === 'function') {
        el.addEventListener(key.slice(2), value);
      } else {
        el.setAttribute(key, value);
      }
    });
    children.forEach(child => {
      if (typeof child === 'string') {
        el.appendChild(document.createTextNode(child));
      } else if (child instanceof Node) {
        el.appendChild(child);
      }
    });
    return el;
  }

  /**
   * Debounce function
   */
  function debounce(fn, delay) {
    let timeoutId;
    return function(...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  /**
   * Check if Web Share API is available
   */
  function isShareApiAvailable() {
    return navigator.share !== undefined;
  }

  /**
   * Check if Clipboard API is available
   */
  function isClipboardApiAvailable() {
    return navigator.clipboard && navigator.clipboard.writeText;
  }

  // ==========================================================================
  // Toast Notification System
  // ==========================================================================
  const Toast = {
    /**
     * Show a toast notification
     * @param {string} message - Message to display
     * @param {'success'|'error'|'info'} type - Toast type
     * @param {number} duration - Duration in ms (optional)
     */
    show(message, type = 'info', duration = CONFIG.toastDuration) {
      if (!elements.toastContainer) return;

      const toast = createElement('div', {
        class: `toast toast--${type}`,
        role: 'alert',
        'aria-live': 'polite'
      }, [message]);

      elements.toastContainer.appendChild(toast);

      // Auto remove
      setTimeout(() => {
        this.remove(toast);
      }, duration);
    },

    /**
     * Remove toast with animation
     * @param {HTMLElement} toast - Toast element to remove
     */
    remove(toast) {
      if (!toast || !toast.parentNode) return;

      toast.classList.add('removing');
      toast.addEventListener('animationend', () => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, { once: true });
    },

    /**
     * Show success toast
     */
    success(message) {
      this.show(message, 'success');
    },

    /**
     * Show error toast
     */
    error(message) {
      this.show(message, 'error');
    },

    /**
     * Show info toast
     */
    info(message) {
      this.show(message, 'info');
    }
  };

  // ==========================================================================
  // Share Functionality
  // ==========================================================================
  const Share = {
    /**
     * Trigger native share or fallback
     */
    async trigger() {
      const shareData = CONFIG.shareData;

      if (isShareApiAvailable()) {
        try {
          await navigator.share(shareData);
          Toast.success(CONFIG.shareSuccessText);
        } catch (err) {
          // User cancelled or error - not an error per se
          if (err.name !== 'AbortError') {
            console.warn('Share failed:', err);
            this.fallback();
          }
        }
      } else {
        this.fallback();
      }
    },

    /**
     * Fallback when Web Share API is not available
     * Copies link to clipboard and shows toast
     */
    fallback() {
      if (isClipboardApiAvailable()) {
        navigator.clipboard.writeText(window.location.href)
          .then(() => {
            Toast.success(CONFIG.copyText);
          })
          .catch(() => {
            Toast.error(CONFIG.shareErrorText);
          });
      } else {
        // Ultimate fallback - show prompt with URL
        this.showUrlPrompt();
      }
    },

    /**
     * Show a prompt with the URL for manual copying
     */
    showUrlPrompt() {
      const url = window.location.href;
      const message = `Partagez ce lien : ${url}`;

      // Create a temporary input for easy copying
      const input = createElement('input', {
        type: 'text',
        value: url,
        readonly: true,
        style: 'position:absolute;left:-9999px;'
      });
      document.body.appendChild(input);
      input.select();

      try {
        document.execCommand('copy');
        Toast.success(CONFIG.copyText);
      } catch (e) {
        Toast.error(CONFIG.shareErrorText);
        // Show URL in alert as last resort
        alert(message);
      } finally {
        document.body.removeChild(input);
      }
    }
  };

  // ==========================================================================
  // Copy Link Functionality
  // ==========================================================================
  const CopyLink = {
    /**
     * Copy current page URL to clipboard
     */
    async copy() {
      const btn = elements.copyBtn;
      const url = window.location.href;

      try {
        if (isClipboardApiAvailable()) {
          await navigator.clipboard.writeText(url);
        } else {
          // Fallback for older browsers
          this.legacyCopy(url);
        }

        this.setButtonState(btn, true);
        Toast.success(CONFIG.copyText);
      } catch (err) {
        console.error('Copy failed:', err);
        this.legacyCopy(url);
      }
    },

    /**
     * Legacy copy method using execCommand
     */
    legacyCopy(text) {
      const input = createElement('input', {
        type: 'text',
        value: text,
        readonly: true,
        style: 'position:absolute;left:-9999px;'
      });
      document.body.appendChild(input);
      input.select();

      try {
        document.execCommand('copy');
        this.setButtonState(elements.copyBtn, true);
        Toast.success(CONFIG.copyText);
      } catch (e) {
        Toast.error(CONFIG.copyErrorText);
      } finally {
        document.body.removeChild(input);
      }
    },

    /**
     * Update button visual state
     * @param {HTMLElement} btn - Button element
     * @param {boolean} copied - Whether copy succeeded
     */
    setButtonState(btn, copied) {
      if (!btn) return;

      btn.classList.add('copied');
      const label = btn.querySelector('.action-label');
      const originalLabel = label?.textContent;

      if (label && originalLabel) {
        label.textContent = 'Copié !';
      }

      setTimeout(() => {
        btn.classList.remove('copied');
        if (label && originalLabel) {
          label.textContent = originalLabel;
        }
      }, 2000);
    }
  };

  // ==========================================================================
  // Platform Buttons Interactions
  // ==========================================================================
  const PlatformButtons = {
    /**
     * Initialize platform button enhancements
     */
    init() {
      elements.platformBtns = document.querySelectorAll('.platform-btn');

      elements.platformBtns.forEach((btn) => {
        // Keyboard support
        btn.addEventListener('keydown', this.handleKeydown.bind(this));

        // Touch feedback for mobile
        btn.addEventListener('touchstart', this.handleTouchStart, { passive: true });
        btn.addEventListener('touchend', this.handleTouchEnd, { passive: true });
      });
    },

    /**
     * Handle keyboard navigation
     */
    handleKeydown(event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.currentTarget.click();
      }
    },

    /**
     * Touch start feedback
     */
    handleTouchStart(event) {
      event.currentTarget.style.transform = 'scale(0.95)';
    },

    /**
     * Touch end feedback
     */
    handleTouchEnd(event) {
      const btn = event.currentTarget;
      // Reset after a brief delay to show press state
      setTimeout(() => {
        btn.style.transform = '';
      }, 150);
    }
  };

  // ==========================================================================
  // Avatar & Photo Interactions
  // ==========================================================================
  const VisualEffects = {
    /**
     * Initialize visual interactions
     */
    init() {
      // Parallax effect on mouse move (desktop only)
      if (!this.isTouchDevice()) {
        document.addEventListener('mousemove', debounce(this.handleMouseMove.bind(this), 16));
      }
    },

    /**
     * Check if device supports touch
     */
    isTouchDevice() {
      return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    },

    /**
     * Handle mouse move for subtle parallax on avatar
     */
    handleMouseMove(event) {
      const avatarWrapper = document.querySelector('.avatar-wrapper');

      if (avatarWrapper) {
        const rect = avatarWrapper.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const deltaX = (event.clientX - centerX) / 30;
        const deltaY = (event.clientY - centerY) / 30;

        avatarWrapper.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
      }
    }
  };

  // ==========================================================================
  // Performance: Intersection Observer for Animations
  // ==========================================================================
  const AnimationObserver = {
    /**
     * Initialize intersection observer for scroll animations
     */
    init() {
      if (!('IntersectionObserver' in window)) return;

      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
      });

      // Observe elements that should animate on scroll
      document.querySelectorAll('.platform-btn, .action-btn').forEach(el => {
        observer.observe(el);
      });
    }
  };

  // ==========================================================================
  // Letter Modal Functionality
  // ==========================================================================
  const LetterModal = {
    /**
     * Open the letter modal
     */
    open() {
      const modal = elements.letterModal;
      if (!modal) return;

      modal.hidden = false;
      // Force reflow for animation
      modal.offsetHeight;
      document.body.style.overflow = 'hidden';

      // Focus trap - focus close button
      setTimeout(() => {
        if (elements.modalClose) {
          elements.modalClose.focus();
        }
      }, 100);
    },

    /**
     * Close the letter modal
     */
    close() {
      const modal = elements.letterModal;
      if (!modal) return;

      modal.hidden = true;
      document.body.style.overflow = '';
    },

    /**
     * Toggle modal state
     */
    toggle() {
      const modal = elements.letterModal;
      if (!modal) return;

      if (modal.hidden) {
        this.open();
      } else {
        this.close();
      }
    },

    /**
     * Handle keydown for accessibility (Escape to close)
     */
    handleKeydown(event) {
      if (event.key === 'Escape') {
        this.close();
      }

      // Trap focus within modal
      if (event.key === 'Tab') {
        this.trapFocus(event);
      }
    },

    /**
     * Focus trap within modal
     */
    trapFocus(event) {
      const modal = elements.letterModal;
      if (!modal || modal.hidden) return;

      const focusableElements = modal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    },

    /**
     * Download the letter image
     */
    async download() {
      const imageUrl = 'assets/CORPSBEILLE%20POCHETTE%20TRACK%20OFFICIEL.png';
      const fileName = 'CORPSBEILLE-POCHETTE-TRACK-OFFICIEL.png';

      try {
        const response = await fetch(imageUrl);
        const blob = await response.blob();

        // Create download link
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        Toast.success('Lettre téléchargée avec succès !');

        // Close modal after a short delay to let user see the toast
        setTimeout(() => {
          this.close();
        }, 800);
      } catch (err) {
        console.error('Download failed:', err);
        Toast.error('Erreur lors du téléchargement. Réessayez plus tard.');
      }
    }
  };

  // ==========================================================================
  // Initialize Application
  // ==========================================================================
  function init() {
    // Cache DOM elements
    elements.shareBtn = $('#shareBtn');
    elements.copyBtn = $('#copyBtn');
    elements.letterBtn = $('#letterBtn');
    elements.letterModal = $('#letterModal');
    elements.modalClose = $('#modalClose');
    elements.modalImage = $('#modalImage');
    elements.downloadBtn = $('#downloadBtn');
    elements.toastContainer = $('#toastContainer');

    // Initialize modules
    PlatformButtons.init();
    VisualEffects.init();
    AnimationObserver.init();

    // Event Listeners
    if (elements.shareBtn) {
      elements.shareBtn.addEventListener('click', Share.trigger);
    }

    if (elements.copyBtn) {
      elements.copyBtn.addEventListener('click', CopyLink.copy);
    }

    // Letter Modal Events
    if (elements.letterBtn) {
      elements.letterBtn.addEventListener('click', () => LetterModal.open());
    }

    if (elements.modalClose) {
      elements.modalClose.addEventListener('click', () => LetterModal.close());
    }

    if (elements.letterModal) {
      // Close on overlay click (but not on container click)
      elements.letterModal.addEventListener('click', (event) => {
        if (event.target === elements.letterModal) {
          LetterModal.close();
        }
      });

      // Keyboard support
      elements.letterModal.addEventListener('keydown', (event) => LetterModal.handleKeydown(event));
    }

    if (elements.downloadBtn) {
      elements.downloadBtn.addEventListener('click', () => LetterModal.download());
    }

    // Handle visibility change for performance
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        // Page is hidden - could pause animations here if needed
      }
    });

    // Log initialization in development
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      console.log('%c🎵 CORPSBEILLE - Links Page Initialized', 'color: #e8b44c; font-size: 14px; font-weight: bold;');
      console.log('%cWeb Share API:', 'color: #a3a3a3;', isShareApiAvailable() ? 'Available ✓' : 'Not available - using fallback');
      console.log('%cClipboard API:', 'color: #a3a3a3;', isClipboardApiAvailable() ? 'Available ✓' : 'Not available - using fallback');
      console.log('%cFont Awesome:', 'color: #a3a3a3;', 'Loaded via CDN ✓');
    }
  }

  // ==========================================================================
  // Start when DOM is ready
  // ==========================================================================
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();