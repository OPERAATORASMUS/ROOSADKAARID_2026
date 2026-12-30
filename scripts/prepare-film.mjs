import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const baseURL = process.env.RK_PREVIEW_URL || 'http://127.0.0.1:5173';
const requestedTime = Number(process.argv[2] || 40);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route(`${baseURL}/__prepare-film__`, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Kaadri ettevalmistus</title>' }));
  await page.goto(`${baseURL}/__prepare-film__`);
  const result = await page.evaluate(async ({ baseURL, requestedTime }) => {
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.src = `${baseURL}/tasustavideo.mp4`;
    document.body.append(video);
    await new Promise((resolve, reject) => {
      video.addEventListener('loadedmetadata', resolve, { once: true });
      video.addEventListener('error', reject, { once: true });
    });
    const metadata = { duration: video.duration, width: video.videoWidth, height: video.videoHeight };
    video.currentTime = Math.min(requestedTime, video.duration - 1);
    await new Promise(resolve => video.addEventListener('seeked', resolve, { once: true }));
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = Math.round(1280 * video.videoHeight / video.videoWidth);
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const original = canvas.toDataURL('image/png');
    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const index = (y * canvas.width + x) * 4;
        const luminance = (image.data[index] * 0.299 + image.data[index + 1] * 0.587 + image.data[index + 2] * 0.114) / 255;
        const threshold = bayer[(Math.floor(y / 2) % 4) * 4 + Math.floor(x / 2) % 4] / 16;
        const level = Math.min(1, Math.floor(luminance * 4 + threshold) / 4);
        image.data[index] = 16 + level * 235;
        image.data[index + 1] = 13 + level * 109;
        image.data[index + 2] = 18 + level * 170;
      }
    }
    context.putImageData(image, 0, 0);
    const poster = canvas.toDataURL('image/webp', 0.92);
    video.remove();
    return { metadata, original, poster };
  }, { baseURL, requestedTime });
  await mkdir('.qa', { recursive: true });
  await writeFile('.qa/film-original-frame.png', Buffer.from(result.original.split(',')[1], 'base64'));
  await writeFile('source/public/aftermovie-poster.webp', Buffer.from(result.poster.split(',')[1], 'base64'));
  await writeFile('.qa/film-metadata.json', JSON.stringify(result.metadata, null, 2));
  console.log(result.metadata);
} finally {
  await browser.close();
}
