import { expect, test } from '@playwright/test';
import { content } from '../source/src/content';

for (const viewport of [
  { name: 'desktop', width: 1440, height: 960 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'small-mobile', width: 320, height: 667 },
]) {
  test(`all sections are readable and fit: ${viewport.name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('.artwork canvas')).toBeVisible();
    const text = await page.locator('.theme-intro p, .theme-statement, .theme-outro').allTextContents();
    expect(text.map(value => value.replace(/\s+/g, ' ').trim())).toEqual([...content.theme]);

    for (const section of ['teema', 'piletid', 'film', 'toetajad', 'kontakt']) {
      const element = page.locator(`#${section}`);
      await element.scrollIntoViewIfNeeded();
      await expect(element).toBeVisible();
      await element.locator('img').evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode().catch(() => undefined))));
      await page.screenshot({ path: `.qa/${section}-${viewport.name}.png` });
      const layout = await page.evaluate(() => {
        const elements = Array.from(document.querySelectorAll('.fashion-ticket, .footer-information > div, .chapter-nav'));
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          spill: elements.filter(element => element.scrollWidth > element.clientWidth + 3).map(element => element.className),
        };
      });
      expect(layout.overflow).toBe(false);
      expect(layout.spill).toEqual([]);
    }
    const sponsors = page.locator('.sponsor img');
    await expect(sponsors).toHaveCount(15);
    expect(await sponsors.evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    await expect(page.locator('.sponsor__placeholder')).toHaveCount(0);
    expect(errors).toEqual([]);
    await page.screenshot({ path: `.qa/site-${viewport.name}.png`, fullPage: true });
  });
}

test('four ticket types preserve prices and expose their descriptions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#piletid');
  await expect(page.locator('.fashion-ticket')).toHaveCount(4);
  for (const ticket of content.tickets) {
    const item = page.locator(`.fashion-ticket--${ticket.style}`);
    await expect(item.locator('h3')).toHaveText(ticket.name);
    await expect(item.locator('.fashion-ticket__price')).toContainText(String(ticket.price));
    await expect(item.locator('[data-ticket-link]')).toHaveAttribute('href', `${content.links.tickets}?ticket=${ticket.id}`);
  }
  const vip = page.locator('.fashion-ticket--vip details');
  await vip.locator('summary').click();
  await expect(vip.locator('p')).toBeVisible();
  await expect(vip.locator('p')).toHaveText(content.tickets[2].description);
  await vip.locator('summary').click();
  await expect(vip.locator('p')).not.toBeVisible();
  await expect(page.locator('.fashion-ticket--supporter details p')).toHaveText(content.tickets[3].description);
});

test('chapter links navigate and system reduced motion stays supported', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.skip-intro')).toBeHidden({ timeout: 5000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.experience')).toHaveAttribute('data-effects', 'off');
  await expect(page.getByRole('switch')).toHaveCount(0);
  await page.locator('.chapter-nav a[href="#film"]').click();
  await expect(page).toHaveURL(/#film$/);
  await expect(page.locator('#film-title')).toBeInViewport();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.experience')).toHaveAttribute('data-effects', 'on');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.experience')).toHaveAttribute('data-effects', 'off');
  await expect(page.locator('.theme-statement')).not.toHaveCSS('clip-path', /inset\(0px 0px 100%/);
});

test('brand artwork, social icons, contact button and Boost logo render', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const logo = page.locator('.masthead .wordmark__sign img');
  await logo.evaluate((image: HTMLImageElement) => image.decode());
  expect(await logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('.masthead .social-link svg')).toBeVisible();
  await page.locator('#toetajad').scrollIntoViewIfNeeded();
  const boost = page.getByRole('img', { name: 'Boost Juice', exact: true });
  await boost.evaluate((image: HTMLImageElement) => image.decode());
  expect(await boost.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await page.locator('#kontakt').scrollIntoViewIfNeeded();
  await expect(page.locator('.footer-social-link svg')).toHaveCount(3);
  await expect(page.locator('.contact-button')).toHaveAttribute('href', `mailto:${content.event.email}`);
  await expect(page.locator('.contact-button')).toHaveText('Kirjuta meile');
  await expect(page.locator('.contact-button svg')).toBeVisible();
});

test('theme heading glitches periodically and text blocks reveal in cut strips', async ({ page }) => {
  await page.goto('/');
  await page.locator('#theme-title').scrollIntoViewIfNeeded();
  const word = page.locator('.theme-title__word');
  await expect(word).toHaveClass(/is-glitching/, { timeout: 6000 });
  await expect(word).toHaveText('GLITCH');
  expect(await word.evaluate(element => getComputedStyle(element, '::before').animationName)).toBe('glitch-channel-a');
  await page.screenshot({ path: '.qa/theme-active-glitch.png' });
  const block = page.locator('.theme-statement');
  await block.scrollIntoViewIfNeeded();
  await expect(block).toHaveClass(/is-revealing/, { timeout: 2000 });
  await page.waitForTimeout(210);
  await expect(block).toHaveCSS('clip-path', /polygon/);
  await page.screenshot({ path: '.qa/theme-block-glitch.png' });
  await expect(block).not.toHaveClass(/is-revealing/, { timeout: 3000 });
  await expect(block).toHaveCSS('clip-path', 'inset(0px 0px 0%)');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#theme-title').scrollIntoViewIfNeeded();
  await expect(word).not.toHaveClass(/is-glitching/);
  expect(await word.evaluate(element => getComputedStyle(element, '::before').opacity)).toBe('0');
});

test('film never autoplays and all effects disappear during playback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const video = page.locator<HTMLVideoElement>('.aftermovie');
  expect(await video.evaluate(element => element.paused && !element.autoplay)).toBe(true);
  await page.locator('#film').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Vaata filmi' }).click();
  await expect(page.locator('.movie-screen')).toHaveAttribute('data-state', 'playing');
  await expect(page.locator('.movie-cover')).not.toBeVisible();
  await expect(video).toHaveCSS('filter', 'none');
  expect(await video.evaluate(element => element.controls && !element.paused)).toBe(true);
  await video.evaluate(element => element.pause());
  await expect(page.locator('.movie-screen')).toHaveAttribute('data-state', 'paused');
  await expect(page.locator('.movie-cover')).not.toBeVisible();
  await video.evaluate(async element => { element.currentTime = element.duration - 0.2; await element.play(); });
  await expect(page.locator('.movie-screen')).toHaveAttribute('data-state', 'ended', { timeout: 5000 });
  await expect(page.getByRole('button', { name: 'Vaata uuesti' })).toBeVisible();
  await page.screenshot({ path: '.qa/film-replay.png' });
});

test('Fienta opens the real embedded VIP choice and returns focus on close', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const frame = page.locator('#fienta_iframe');
  await expect(frame).toBeAttached({ timeout: 10000 });
  const ticket = page.locator('.fashion-ticket--vip [data-ticket-link]');
  await ticket.click();
  await expect(frame).toBeVisible();
  await expect.poll(() => page.frames().some(child => child.url().startsWith(content.links.tickets))).toBe(true);
  await expect(frame).toHaveAttribute('title', content.sections.checkoutTitle);
  await expect(frame).toHaveCSS('filter', 'invert(0.92) hue-rotate(180deg)');
  await expect(frame).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await page.locator('.checkout-shell').evaluate(element => getComputedStyle(element).backgroundImage.startsWith('url("data:image/'))).toBe(true);
  const checkout = page.frameLocator('#fienta_iframe');
  await expect(checkout.locator('select[name="qty[744267]"]')).toHaveValue('1', { timeout: 15000 });
  await expect(page.locator('.experience')).toHaveAttribute('inert', '');
  await page.screenshot({ path: '.qa/checkout-dark-desktop.png' });
  await checkout.locator('#embed-close').click();
  await expect(frame).not.toBeVisible();
  await expect(page.locator('.experience')).not.toHaveAttribute('inert');
  await expect(ticket).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await ticket.click();
  await expect(page.getByRole('button', { name: 'Sulge piletiost' })).toBeVisible();
  await expect(checkout.locator('select[name="qty[744267]"]')).toHaveValue('1');
  await page.screenshot({ path: '.qa/checkout-dark-mobile.png' });
  await page.keyboard.press('Escape');
  await expect(frame).not.toBeVisible();
  await expect(ticket).toBeFocused();
});

test('venue and cloth background are shared across the event page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.hero-footer__venue')).toContainText('Rocca Al Mare kool');
  await expect(page.locator('.footer-information')).toContainText('Rocca Al Mare kool');
  await expect(page.locator('.experience')).not.toContainText('Kooli AS');
  await expect(page.locator('.artwork canvas')).toBeVisible();
  expect(await page.locator('.tickets-section').evaluate(element => getComputedStyle(element, '::before').backgroundImage.startsWith('url("data:image/'))).toBe(true);
});

test('a failed video load can be retried without covering the play control', async ({ page }) => {
  let fail = true;
  await page.setViewportSize({ width: 320, height: 667 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(url => url.pathname.endsWith('.mp4'), route => fail ? route.abort() : route.continue());
  await page.goto('/');
  await page.locator('#film').scrollIntoViewIfNeeded();
  await expect(page.locator('.movie-error')).toBeVisible();
  const frame = await page.locator('.movie-screen').boundingBox();
  const error = await page.locator('.movie-error').boundingBox();
  expect(error!.y).toBeGreaterThanOrEqual(frame!.y + frame!.height);
  fail = false;
  await page.getByRole('button', { name: 'Vaata filmi' }).click();
  await expect(page.locator('.movie-screen')).toHaveAttribute('data-state', 'playing');
  await expect(page.locator('.movie-error')).not.toBeVisible();
});

test('a slow checkout provider does not hold up the artwork or event details', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('https://fienta.com/embed.js', async route => { await gate; await route.abort(); });
  const navigation = page.goto('/', { waitUntil: 'domcontentloaded' });
  try {
    await expect(page.locator('.ticket-link')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('.artwork canvas')).toBeVisible({ timeout: 5000 });
  } finally {
    release();
    await navigation;
  }
});
