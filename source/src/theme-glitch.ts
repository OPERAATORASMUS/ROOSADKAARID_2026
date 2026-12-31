type Timing = {
  firstDelay: readonly [number, number];
  delay: readonly [number, number];
};

function setupWordGlitch(word: HTMLElement, timing: Timing, onActive?: (active: boolean) => void, observedElement: Element = word) {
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
    onActive?.(false);
  }

  function schedule(first = false) {
    reset();
    if (!enabled || !visible || document.hidden) return;
    const [minimum, maximum] = first ? timing.firstDelay : timing.delay;
    timeout = window.setTimeout(() => {
      let frame = 0;
      word.dataset.glitchText = fragments[frame];
      word.classList.add('is-glitching');
      onActive?.(true);
      interval = window.setInterval(() => {
        frame++;
        word.dataset.glitchText = fragments[Math.min(frame, fragments.length - 1)];
      }, 145);
      finishTimeout = window.setTimeout(() => schedule(), 740);
    }, minimum + Math.random() * (maximum - minimum));
  }

  const observer = new IntersectionObserver(([entry]) => {
    const next = entry.isIntersecting;
    if (next === visible) return;
    visible = next;
    schedule(true);
  }, { threshold: 0.25 });
  observer.observe(observedElement);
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

export function setupThemeGlitch() {
  return setupWordGlitch(document.querySelector<HTMLElement>('.theme-title__word')!, {
    firstDelay: [1300, 2700],
    delay: [4000, 7500],
  });
}

export function setupHeroGlitch(onActive: (active: boolean) => void) {
  return setupWordGlitch(document.querySelector<HTMLElement>('.hero-theme__word')!, {
    firstDelay: [1800, 2600],
    delay: [2500, 3800],
  }, onActive, document.querySelector('.artwork')!);
}
