// utils/effects.js
/**
 * Lightweight haptic feedback for supported devices
 * @param {string} type - 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'tap'
 */
export function haptic(type = 'light') {
  if (typeof navigator === 'undefined' || !navigator.vibrate) return;

  const patterns = {
    light: 12,
    medium: 25,
    heavy: 40,
    success: [15, 40, 15],
    error: [30, 50, 30],
    tap: 8
  };

  try {
    navigator.vibrate(patterns[type] || patterns.light);
  } catch (error) {
    // Ignore vibration errors
  }
}

/**
 * Animate a numeric element from current value to a target value
 * @param {HTMLElement} el - DOM element
 * @param {number} target - Target value
 * @param {Function} formatter - Format function
 * @param {number} duration - Animation duration in ms
 */
export function animateCount(el, target, formatter = (x) => String(x), duration = 800) {
  if (!el) return;

  el.dataset.target = String(target);

  const start = parseFloat(el.dataset.value) || 0;
  const startTime = performance.now();

  if (Math.abs(target - start) < 1) {
    el.textContent = formatter(target);
    el.dataset.value = String(target);
    return;
  }

  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    const current = start + (target - start) * ease;

    el.textContent = formatter(current);
    el.dataset.value = String(current);

    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      el.textContent = formatter(target);
      el.dataset.value = String(target);
    }
  }

  requestAnimationFrame(tick);
}

/**
 * Replace an element's content with skeleton loading state
 * @param {HTMLElement} el - DOM element
 * @param {number} lines - Number of skeleton lines
 * @param {string} height - Line height
 */
export function skeletonize(el, lines = 1, height = '14px') {
  if (!el) return;

  const widths = [];
  for (let i = 0; i < lines; i++) {
    widths.push(70 + Math.random() * 30);
  }

  el.innerHTML = widths.map((w) =>
    `<div class="skeleton" style="height:${height};margin-bottom:8px;width:${w}%"></div>`
  ).join('');

  el.classList.add('skeleton-container');
}

/**
 * Remove skeleton loading state
 * @param {HTMLElement} el - DOM element
 */
export function deskeletonize(el) {
  if (!el) return;
  el.classList.remove('skeleton-container');
  el.innerHTML = '';
}

/**
 * Fade out and remove a node
 * @param {HTMLElement} node - DOM element
 * @param {number} ms - Duration in ms
 */
export function fadeOutNode(node, ms = 220) {
  if (!node) return;

  node.style.transition = `opacity ${ms}ms ease, transform ${ms}ms ease`;
  node.style.opacity = '0';
  node.style.transform = 'scale(0.96)';

  setTimeout(() => {
    try {
      if (node.parentNode) {
        node.parentNode.removeChild(node);
      }
    } catch (error) {
      // Ignore
    }
  }, ms);
}

/**
 * Fade in a node
 * @param {HTMLElement} node - DOM element
 * @param {number} ms - Duration in ms
 */
export function fadeInNode(node, ms = 220) {
  if (!node) return;

  node.style.opacity = '0';
  node.style.transition = `opacity ${ms}ms ease, transform ${ms}ms ease`;

  requestAnimationFrame(() => {
    node.style.opacity = '1';
    node.style.transform = 'scale(1)';
  });
}

/**
 * Scroll to an element smoothly
 * @param {HTMLElement} el - DOM element
 * @param {Object} options - Scroll options
 */
export function scrollToElement(el, options = { behavior: 'smooth', block: 'start' }) {
  if (!el) return;
  try {
    el.scrollIntoView(options);
  } catch (error) {
    window.scrollTo({
      top: el.offsetTop - 60,
      behavior: 'smooth'
    });
  }
}

/**
 * Trigger a subtle pulse animation on an element
 * @param {HTMLElement} el - DOM element
 * @param {number} duration - Animation duration
 */
export function pulseElement(el, duration = 300) {
  if (!el) return;
  
  el.style.transition = `transform ${duration}ms ease`;
  el.style.transform = 'scale(1.05)';
  
  setTimeout(() => {
    el.style.transform = 'scale(1)';
  }, duration);
}