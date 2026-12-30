import { content } from './content';

export function setupFilm() {
  const screen = document.querySelector<HTMLElement>('.movie-screen')!;
  const video = screen.querySelector<HTMLVideoElement>('video')!;
  const source = video.querySelector<HTMLSourceElement>('source')!;
  const button = screen.querySelector<HTMLButtonElement>('.movie-play')!;
  const label = button.querySelector('span')!;
  const error = document.querySelector<HTMLElement>('.movie-error')!;
  let loaded = false;
  let playAttempt = 0;

  function load() {
    if (loaded) return;
    loaded = true;
    source.src = source.dataset.src!;
    video.preload = 'metadata';
    video.load();
  }

  const preloadObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      load();
      preloadObserver.disconnect();
    }
  }, { rootMargin: '350px' });
  preloadObserver.observe(screen);

  const visibilityObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && !video.paused && !document.fullscreenElement) video.pause();
  });
  visibilityObserver.observe(screen);

  async function play() {
    const attempt = ++playAttempt;
    load();
    if (video.error || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) video.load();
    error.hidden = true;
    if (video.ended) video.currentTime = 0;
    try {
      await video.play();
      if (attempt === playAttempt) video.focus({ preventScroll: true });
    } catch {
      if (attempt !== playAttempt) return;
      screen.dataset.state = 'error';
      error.hidden = false;
    }
  }

  function onPlaying() { screen.dataset.state = 'playing'; error.hidden = true; }
  function onPause() { if (!video.ended) screen.dataset.state = 'paused'; }
  function onEnded() { screen.dataset.state = 'ended'; label.textContent = content.sections.filmReplay; }
  function onError() { screen.dataset.state = 'error'; error.hidden = false; }

  button.addEventListener('click', play);
  video.addEventListener('playing', onPlaying);
  video.addEventListener('pause', onPause);
  video.addEventListener('ended', onEnded);
  video.addEventListener('error', onError);
  source.addEventListener('error', onError);

  return () => {
    preloadObserver.disconnect();
    visibilityObserver.disconnect();
    button.removeEventListener('click', play);
    video.removeEventListener('playing', onPlaying);
    video.removeEventListener('pause', onPause);
    video.removeEventListener('ended', onEnded);
    video.removeEventListener('error', onError);
    source.removeEventListener('error', onError);
    playAttempt++;
    video.pause();
  };
}
