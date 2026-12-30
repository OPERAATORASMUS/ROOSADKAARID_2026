import { devices, expect, test, type Page } from '@playwright/test';

async function openHero(page: Page) {
  await page.goto('/');
  await expect(page.locator('.artwork canvas')).toBeVisible();
  await expect(page.locator('.skip-intro')).toBeHidden({ timeout: 5000 });
  await page.evaluate(() => document.fonts.ready);
}

async function artworkPixels(page: Page) {
  return page.locator('.artwork canvas').evaluate((canvas: HTMLCanvasElement) => {
    const sample = document.createElement('canvas');
    sample.width = 300;
    sample.height = 200;
    const context = sample.getContext('2d')!;
    context.drawImage(canvas, 0, 0, sample.width, sample.height);
    const pixels = context.getImageData(0, 0, sample.width, sample.height).data;
    let pink = 0;
    let light = 0;
    let blue = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      const [r, g, b] = [pixels[index], pixels[index + 1], pixels[index + 2]];
      if (r > 65 && r > g * 1.8 && b > g * 1.3) pink++;
      if (r > 150 && g > 150 && b > 150) light++;
      if (b > 70 && b > r * 1.4 && b > g * 1.3) blue++;
    }
    return { pink, light, blue };
  });
}

for (const viewport of [
  { name: 'desktop', width: 1440, height: 960 },
  { name: 'wide', width: 1920, height: 1080 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'small-mobile', width: 320, height: 667 },
]) {
  test(`hero renders and fits: ${viewport.name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.setViewportSize(viewport);
    await openHero(page);
    await expect(page.locator('.artwork canvas')).toHaveAttribute('data-renderer', 'webgl');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('ROOSAD KÄÄRID 2027: GLITCH');
    const pixels = await artworkPixels(page);
    expect(pixels.pink).toBeGreaterThan(2000);
    expect(pixels.light).toBeGreaterThan(1000);
    const layout = await page.evaluate(() => {
      const actions = document.querySelector('.hero-actions')!.getBoundingClientRect();
      const footer = document.querySelector('.hero-footer')!.getBoundingClientRect();
      const edge = document.querySelector('.theme-edge')!.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        actionsBottom: actions.bottom,
        footerTop: footer.top,
        footerBottom: footer.bottom,
        edgeTop: edge.top,
      };
    });
    expect(layout.overflow).toBe(false);
    expect(layout.actionsBottom).toBeLessThan(layout.footerTop);
    expect(layout.footerBottom).toBeLessThan(viewport.height);
    expect(layout.edgeTop).toBeLessThan(viewport.height);
    expect(errors).toEqual([]);
    await page.screenshot({ path: `.qa/hero-${viewport.name}.png` });
  });
}

test('cutting the textile reveals a blue layer', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await openHero(page);
  const before = await artworkPixels(page);
  await page.mouse.move(160, 450);
  await page.mouse.move(1000, 590, { steps: 30 });
  const after = await artworkPixels(page);
  expect(after.blue).toBeGreaterThan(before.blue + 120);
  await page.screenshot({ path: '.qa/hero-cut.png' });
});

test('system reduced motion freezes artwork without a manual switch', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('rk-effects', 'off'));
  await openHero(page);
  await expect(page.getByRole('switch')).toHaveCount(0);
  await expect(page.locator('.experience')).toHaveAttribute('data-effects', 'on');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.experience')).toHaveAttribute('data-effects', 'off');
  const frozen = await page.locator('.artwork canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await page.mouse.move(160, 250);
  await page.mouse.move(850, 430, { steps: 15 });
  await page.waitForTimeout(150);
  const later = await page.locator('.artwork canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  expect(later).toBe(frozen);
  await page.reload();
  await expect(page.locator('.experience')).toHaveAttribute('data-effects', 'off');
  await expect(page.locator('.skip-intro')).toBeHidden();
});

test('reduced motion and the WebGL-free fallback keep the page usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type !== '2d') return null;
      return original.call(this, type, ...args);
    } as typeof original;
  });
  await openHero(page);
  await expect(page.locator('.artwork canvas')).toHaveAttribute('data-renderer', '2d');
  await expect(page.locator('.experience')).toHaveAttribute('data-effects', 'off');
  await expect(page.getByRole('switch')).toHaveCount(0);
  expect((await artworkPixels(page)).light).toBeGreaterThan(1000);
  await expect(page.locator('.ticket-link')).toHaveAttribute('href', 'https://fienta.com/et/roosad-kaarid-2027');
  await page.screenshot({ path: '.qa/hero-fallback.png' });
});

test('entry is skippable and a blocked embed falls back to a new tab', async ({ page, context }) => {
  await page.route('https://fienta.com/embed.js', route => route.abort());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Jäta avang vahele' }).click();
  await expect(page.locator('.skip-intro')).toBeHidden();
  const ticket = page.locator('.ticket-link');
  await expect(ticket).toBeFocused();
  await context.route('https://fienta.com/**', route => route.fulfill({ contentType: 'text/html', body: '<title>Piletid</title>' }));
  const popupPromise = page.waitForEvent('popup');
  await ticket.click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  expect(popup.url()).toBe('https://fienta.com/et/roosad-kaarid-2027');
});

test('countdown uses the Estonian event time and handles the ending', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-22T16:00:00Z'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openHero(page);
  await expect(page.locator('[data-unit="0"]')).toHaveText('01');
  await expect(page.locator('[data-unit="1"]')).toHaveText('00');
  await page.clock.setFixedTime(new Date('2027-01-24T16:00:00Z'));
  await expect(page.locator('.countdown__label')).toHaveText('Moeshow on lõppenud');
  await expect(page.locator('[data-unit="0"]')).toHaveText('00');
});

test('touch devices get the lighter shader and can cut horizontally', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...devices['iPhone 13'], baseURL });
  const page = await context.newPage();
  await openHero(page);
  await expect(page.locator('.artwork canvas')).toHaveAttribute('data-quality', 'light');
  const before = await artworkPixels(page);
  const session = await context.newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 45, y: 430 }] });
  for (let index = 1; index <= 18; index++) {
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 45 + index * 16, y: 430 - index * 2 }] });
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  expect((await artworkPixels(page)).blue).toBeGreaterThan(before.blue + 90);
  await page.screenshot({ path: '.qa/hero-touch.png' });
  await context.close();
});

test('both local fonts load Estonian letters', async ({ page }) => {
  await openHero(page);
  const loaded = await page.evaluate(async () => {
    const characters = 'Õ Ä Ö Ü Š Ž õ ä ö ü š ž';
    const families = ['Redaction', 'IBM Plex Mono'];
    const result = await Promise.all(families.map(async family => {
      const faces = await document.fonts.load(`400 48px "${family}"`, characters);
      return faces.length > 0 && faces.every(face => face.status === 'loaded');
    }));
    const proof = document.createElement('div');
    proof.style.cssText = 'position:fixed;inset:0;z-index:100;background:#100d12;padding:40px;color:#ff37a6';
    for (const family of families) {
      const line = document.createElement('p');
      line.style.cssText = `font:400 44px/1.6 "${family}"`;
      line.textContent = characters;
      proof.append(line);
    }
    document.body.append(proof);
    return result;
  });
  expect(loaded).toEqual([true, true]);
  await page.screenshot({ path: '.qa/estonian-fonts.png' });
});

test('missing font files do not prevent the artwork or ticket link', async ({ page }) => {
  await page.route('**/*.woff2', route => route.abort());
  await openHero(page);
  expect((await artworkPixels(page)).light).toBeGreaterThan(1000);
  await expect(page.locator('.ticket-link')).toBeVisible();
});
