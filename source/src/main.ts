import { gsap } from 'gsap';
import { FabricArtwork } from './artwork';
import { content } from './content';
import { pageSections } from './sections';
import { setupFilm } from './film';
import { setupFabricPrint } from './print';
import { setupCheckout } from './checkout';
import { setupChapterNavigation, setupScrollEffects } from './scroll-effects';
import { setupHeroGlitch, setupThemeGlitch } from './theme-glitch';
import { brandMark, initializeIcons, socialIcon } from './ui';
import './style.css';
import './sections.css';
import './theme-glitch.css';

const { event, hero, links } = content;
const enteredAt = performance.now();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let effectsEnabled = !reducedMotion.matches;
const price = new Intl.NumberFormat('et-EE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Math.min(...content.tickets.map(ticket => ticket.price)));

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <main class="experience" data-effects="${effectsEnabled ? 'on' : 'off'}">
    <section class="hero" id="avaleht" aria-labelledby="event-title">
      <div class="artwork" role="img" aria-label="${hero.artworkDescription}"></div>
      <h1 class="sr-only" id="event-title">${event.name} ${event.year}: ${event.theme}</h1>

      <header class="masthead">
        <a class="wordmark" href="#avaleht" aria-label="${event.name} ${event.year}, avaleht">
          ${brandMark()}
          <span class="wordmark__name">${event.name.split(' ').join('<br>')}</span>
        </a>
        <p class="masthead__descriptor">${event.category}</p>
        <div class="masthead__controls">
          <a class="social-link" href="${links.instagram}" target="_blank" rel="noopener noreferrer">${socialIcon('instagram')}<span>${hero.instagram}</span></a>
        </div>
      </header>

      <div class="hero-kicker">
        <time datetime="${event.startsAt}">${event.date}</time>
        <span class="hero-kicker__theme"><span class="hero-theme__word" data-text="${event.theme}" data-glitch-text="${event.theme}">${event.theme}</span></span>
      </div>

      <aside class="hero-note">
        <span class="hero-note__label">${hero.themeLabel}</span>
        <p>${hero.quote.join('<br>')}</p>
        <span class="hero-note__rule" aria-hidden="true"></span>
      </aside>

      <div class="hero-actions">
        <div class="countdown" role="timer" aria-live="off" aria-label="${hero.countdown}">
          <span class="countdown__label">${hero.countdown}</span>
          <div class="countdown__digits">
            ${hero.countdownUnits.map((unit, index) => `
              ${index ? '<span class="countdown__colon" aria-hidden="true">:</span>' : ''}
              <span class="countdown__unit">
                <span class="countdown__number" data-unit="${index}">00</span>
                <span class="countdown__name">${unit}</span>
              </span>
            `).join('')}
          </div>
        </div>

        <a class="ticket-link" href="${links.tickets}" data-ticket-link target="_blank" rel="noopener noreferrer">
          <span class="ticket-link__name">${hero.tickets}</span>
          <span class="ticket-link__price">${hero.pricePrefix}<strong>${price}</strong></span>
        </a>
      </div>

      <footer class="hero-footer">
        <div class="hero-footer__venue">
          <span>${event.venue}</span>
          <time datetime="${event.startsAt}">${event.time}</time>
        </div>
        <a class="footer-link" href="mailto:${event.email}">${hero.contact}</a>
      </footer>
      <button class="skip-intro" type="button" hidden>${hero.skip}</button>
    </section>

    <div class="theme-edge">
      <span class="theme-edge__title">${event.theme}</span>
      <p>${hero.edgeQuote}</p>
      <time datetime="${event.startsAt}">${event.shortDate}</time>
    </div>
    ${pageSections()}
  </main>
`;
initializeIcons();

const experience = document.querySelector<HTMLElement>('.experience')!;
const skipButton = document.querySelector<HTMLButtonElement>('.skip-intro')!;
const digitElements = document.querySelectorAll<HTMLElement>('[data-unit]');
const countdownLabel = document.querySelector<HTMLElement>('.countdown__label')!;
const startsAt = new Date(event.startsAt).getTime();
const endsAt = new Date(event.endsAt).getTime();

function updateCountdown() {
  const now = Date.now();
  const seconds = Math.max(0, Math.floor((startsAt - now) / 1000));
  const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  digitElements.forEach((element, index) => { element.textContent = String(values[index]).padStart(2, '0'); });
  countdownLabel.textContent = now >= endsAt ? hero.ended : now >= startsAt ? hero.started : hero.countdown;
}

updateCountdown();
const countdownInterval = window.setInterval(updateCountdown, 1000);

// Font loading never holds up the ticket link or the event details.
await Promise.race([
  Promise.all([
    document.fonts.load('400 120px "Redaction"', 'ROOSAD KÄÄRID ÕÄÖÜŠŽ'),
    document.fonts.load('400 16px "IBM Plex Mono"', 'õäöüšž'),
  ]).catch(() => undefined),
  new Promise(resolve => setTimeout(resolve, 1100)),
]);

const artwork = new FabricArtwork(document.querySelector<HTMLElement>('.artwork')!, hero.titleLines, event.theme);
artwork.setEffects(effectsEnabled);
const fabricBackground = artwork.snapshotFabric();
if (fabricBackground) document.documentElement.style.setProperty('--rk-fabric-background', `url("${fabricBackground}")`);
const scrollEffects = setupScrollEffects();
scrollEffects.setEnabled(effectsEnabled);
const themeGlitch = setupThemeGlitch();
themeGlitch.setEnabled(effectsEnabled);
const heroGlitch = setupHeroGlitch(active => artwork.setThemeGlitch(active));
heroGlitch.setEnabled(effectsEnabled);
const cleanupPrint = setupFabricPrint();
const cleanupFilm = setupFilm();
const cleanupNavigation = setupChapterNavigation();
let checkoutOpen = false;
const cleanupCheckout = setupCheckout(open => {
  checkoutOpen = open;
  artwork.setEffects(effectsEnabled && !open);
  themeGlitch.setEnabled(effectsEnabled && !open);
  heroGlitch.setEnabled(effectsEnabled && !open);
});
document.fonts.ready.then(() => { artwork.resize(); scrollEffects.refresh(); });
let intro: gsap.core.Tween | null = null;

function finishIntro() {
  intro?.kill();
  artwork.entrance.value = 1;
  artwork.draw();
  if (document.activeElement === skipButton) {
    document.querySelector<HTMLAnchorElement>('.ticket-link')!.focus({ preventScroll: true });
  }
  skipButton.hidden = true;
}

if (effectsEnabled && !document.querySelector('.artwork')!.hasAttribute('data-fallback')) {
  skipButton.hidden = false;
  intro = gsap.fromTo(artwork.entrance, { value: 0 }, {
    value: 1,
    duration: Math.min(1.25, Math.max(0.1, (1800 - performance.now() + enteredAt) / 1000)),
    ease: 'power2.out',
    onUpdate: () => artwork.draw(),
    onComplete: finishIntro,
  });
}

function setEffects(enabled: boolean) {
  effectsEnabled = enabled;
  experience.dataset.effects = enabled ? 'on' : 'off';
  finishIntro();
  artwork.setEffects(enabled && !checkoutOpen);
  scrollEffects.setEnabled(enabled);
  themeGlitch.setEnabled(enabled && !checkoutOpen);
  heroGlitch.setEnabled(enabled && !checkoutOpen);
}

function onMotionPreference() {
  setEffects(!reducedMotion.matches);
}

reducedMotion.addEventListener('change', onMotionPreference);
skipButton.addEventListener('click', finishIntro);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    clearInterval(countdownInterval);
    intro?.kill();
    reducedMotion.removeEventListener('change', onMotionPreference);
    scrollEffects.destroy();
    themeGlitch.destroy();
    heroGlitch.destroy();
    cleanupPrint();
    cleanupFilm();
    cleanupNavigation();
    cleanupCheckout();
    artwork.destroy();
  });
}
