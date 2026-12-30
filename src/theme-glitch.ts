export function setupThemeGlitch() {
  const word = document.querySelector<HTMLElement>('.theme-title__word')!;
  const original = word.dataset.text!;
  const fragments = ['GL!TCH', 'G1ITCH', 'GLI+CH', 'GL1TCH', original];
  let enabled = false;
  let visible = false;
  let timeout = 0;
  let finishTimeout = 0;
  let interval = 0;

  function reset() {
    clearTimeout(timeout);
    clearTimeout(finishTimeout);
    clearInterval(interval);
    word.classList.remove('is-glitching');
    word.dataset.glitchText = original;
  }

  function schedule(first = false) {
    reset();
    if (!enabled || !visible || document.hidden) return;
    timeout = window.setTimeout(() => {
      let frame = 0;
      word.dataset.glitchText = fragments[frame];
      word.classList.add('is-glitching');
      interval = window.setInterval(() => {
        frame++;
        word.dataset.glitchText = fragments[Math.min(frame, fragments.length - 1)];
      }, 145);
      finishTimeout = window.setTimeout(() => schedule(), 740);
    }, first ? 1300 + Math.random() * 1400 : 4000 + Math.random() * 3500);
  }

  const observer = new IntersectionObserver(([entry]) => {
    const next = entry.isIntersecting;
    if (next === visible) return;
    visible = next;
    schedule(true);
  }, { threshold: 0.25 });
  observer.observe(word);
  function onVisibility() { schedule(true); }
  document.addEventListener('visibilitychange', onVisibility);

  return {
    setEnabled(value: boolean) { enabled = value; schedule(true); },
    destroy() {
      reset();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
