// How It Works keeps FAQ accordion behaviour only.
// Decorative tilt, parallax, flip, and glow effects are not used.

function bindFaqAccordion() {
  const faqItems = document.querySelectorAll('#faq h3');
  faqItems.forEach((item) => {
    item.addEventListener('click', () => {
      const answer = item.nextElementSibling;
      if (answer && answer.tagName === 'P') {
        if (answer.style.maxHeight) {
          answer.style.maxHeight = null;
          answer.style.opacity = '0';
          item.classList.remove('active');
        } else {
          answer.style.maxHeight = `${answer.scrollHeight}px`;
          answer.style.opacity = '1';
          item.classList.add('active');
        }
      }
    });
  });
}

export function initAnimations() {
  bindFaqAccordion();
}

export function enhanceListItems() {}

export default function initAllAnimations() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAnimations);
  } else {
    initAnimations();
  }
}
