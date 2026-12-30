import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function setupScrollEffects() {
  let context: gsap.Context | null = null;
  let refreshFrame = 0;
  const revealElements = Array.from(document.querySelectorAll<HTMLElement>('.theme-intro p, .theme-statement, .theme-outro'));
  revealElements.forEach(element => {
    element.classList.add('glitch-reveal');
    const text = element.querySelector('.theme-statement__large') ?? element;
    element.dataset.glitchCopy = text.textContent!.replace(/\s+/g, ' ').trim();
  });

  function refresh() {
    cancelAnimationFrame(refreshFrame);
    refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  function setEnabled(enabled: boolean) {
    context?.revert();
    context = null;
    revealElements.forEach(element => element.classList.remove('is-revealing'));
    if (!enabled) return;
    context = gsap.context(() => {
      gsap.fromTo('.theme-title', { x: -24 }, {
        x: 0,
        ease: 'none',
        scrollTrigger: { trigger: '.theme-section', start: 'top bottom', end: 'top 20%', scrub: 0.6 },
      });
      revealElements.forEach(element => {
        gsap.fromTo(element, { clipPath: 'inset(0 100% 0 0)', x: -5 }, {
          keyframes: [
            { clipPath: 'polygon(0 0,65% 0,65% 14%,25% 14%,25% 35%,80% 35%,80% 58%,45% 58%,45% 78%,70% 78%,70% 100%,0 100%)', x: 5, duration: 0.16, ease: 'steps(1)' },
            { clipPath: 'polygon(0 0,80% 0,80% 14%,95% 14%,95% 35%,65% 35%,65% 58%,90% 58%,90% 78%,80% 78%,80% 100%,0 100%)', x: -3, duration: 0.18, ease: 'steps(1)' },
            { clipPath: 'polygon(0 0,100% 0,100% 14%,88% 14%,88% 35%,100% 35%,100% 58%,94% 58%,94% 78%,100% 78%,100% 100%,0 100%)', x: 2, duration: 0.18, ease: 'steps(1)' },
            { clipPath: 'inset(0 0 0% 0)', x: 0, duration: 0.20, ease: 'steps(1)' },
          ],
          ease: 'none',
          onStart: () => { element.classList.add('is-revealing'); },
          onComplete: () => { element.classList.remove('is-revealing'); },
          onInterrupt: () => { element.classList.remove('is-revealing'); },
          scrollTrigger: { trigger: element, start: 'top 90%', once: true },
        });
      });
      gsap.fromTo('.fabric-print', { rotation: -10, y: 25 }, {
        rotation: 2, y: -15,
        ease: 'none',
        scrollTrigger: { trigger: '.theme-break', start: 'top bottom', end: 'bottom top', scrub: 0.8 },
      });
      document.querySelectorAll<HTMLElement>('[data-cut-strip]').forEach(strip => {
        const index = Number(strip.dataset.cutStrip);
        gsap.fromTo(strip, { xPercent: index % 2 ? 11 : -11 }, {
          xPercent: 0,
          ease: 'none',
          scrollTrigger: { trigger: strip.parentElement, start: 'top bottom', end: 'top 35%', scrub: 0.5 },
        });
      });
      gsap.fromTo('.fashion-ticket--early', { rotation: -7, y: 22 }, {
        rotation: -4, y: 0, duration: 0.85, ease: 'power2.out',
        scrollTrigger: { trigger: '.ticket-pair', start: 'top 85%', once: true },
      });
      gsap.fromTo('.fashion-ticket--late', { rotation: 7, y: 36 }, {
        rotation: 4, y: 0, duration: 1.0, ease: 'power2.out',
        scrollTrigger: { trigger: '.ticket-pair', start: 'top 85%', once: true },
      });
      gsap.fromTo('.film-heading > span', { x: 12, rotation: -5 }, {
        x: 0, rotation: 0, ease: 'none',
        scrollTrigger: { trigger: '.film-section', start: 'top bottom', end: 'top 30%', scrub: 0.7 },
      });
    });
    refresh();
  }

  const resizeObserver = new ResizeObserver(refresh);
  document.querySelectorAll('.ticket-objects, .theme-section').forEach(element => resizeObserver.observe(element));

  return {
    setEnabled,
    refresh,
    destroy() {
      cancelAnimationFrame(refreshFrame);
      resizeObserver.disconnect();
      context?.revert();
      revealElements.forEach(element => element.classList.remove('is-revealing'));
    },
  };
}

export function setupChapterNavigation() {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.chapter-nav__links a'));
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      links.forEach(link => {
        if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
  }, { rootMargin: '-80px 0px -55% 0px' });
  links.forEach(link => {
    const section = document.querySelector(link.hash);
    if (section) observer.observe(section);
  });
  return () => observer.disconnect();
}
