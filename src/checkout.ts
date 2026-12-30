import { content } from './content';

declare global {
  interface Window {
    fientaEmbed?: { iframeHide: (slug?: string) => void };
  }
}

export function setupCheckout(onVisibility: (open: boolean) => void) {
  const experience = document.querySelector<HTMLElement>('.experience')!;
  let frame: HTMLIFrameElement | null = null;
  let previousTrigger: HTMLAnchorElement | null = null;
  let open = false;
  const dialog = document.createElement('dialog');
  dialog.className = 'checkout-shell';
  dialog.setAttribute('aria-label', content.sections.checkoutTitle);
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'checkout-close';
  closeButton.textContent = content.sections.checkoutClose;
  closeButton.setAttribute('aria-label', content.sections.checkoutCloseLabel);
  dialog.append(closeButton);
  document.body.append(dialog);

  function close() { window.fientaEmbed?.iframeHide(); }
  function onCancel(event: Event) { event.preventDefault(); close(); }
  closeButton.addEventListener('click', close);
  dialog.addEventListener('cancel', onCancel);

  function sync() {
    if (!frame) return;
    const next = frame.style.display !== 'none';
    frame.setAttribute('aria-hidden', String(!next));
    if (next === open) return;
    open = next;
    experience.inert = open;
    onVisibility(open);
    if (open) {
      dialog.showModal();
      closeButton.focus({ preventScroll: true });
    } else {
      if (dialog.open) dialog.close();
      previousTrigger?.focus({ preventScroll: true });
    }
  }

  const frameObserver = new MutationObserver(sync);
  function connect() {
    const candidate = document.querySelector<HTMLIFrameElement>('#fienta_iframe');
    if (!candidate || candidate === frame) return;
    frame = candidate;
    frame.title = content.sections.checkoutTitle;
    frame.tabIndex = -1;
    dialog.prepend(frame);
    frameObserver.observe(frame, { attributes: true, attributeFilter: ['style'] });
    sync();
  }

  function onClick(event: MouseEvent) {
    const target = event.target as Element;
    const anchor = target.closest<HTMLAnchorElement>('a[data-ticket-link]');
    if (anchor) previousTrigger = anchor;
  }
  function onKey(event: KeyboardEvent) {
    if (open && event.key === 'Escape') {
      close();
      event.preventDefault();
    }
  }

  const bodyObserver = new MutationObserver(connect);
  bodyObserver.observe(document.body, { childList: true });
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKey);
  connect();

  return () => {
    bodyObserver.disconnect();
    frameObserver.disconnect();
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKey);
    experience.inert = false;
    if (dialog.open) dialog.close();
    if (frame) { frame.style.display = 'none'; document.body.append(frame); }
    closeButton.removeEventListener('click', close);
    dialog.removeEventListener('cancel', onCancel);
    dialog.remove();
  };
}
