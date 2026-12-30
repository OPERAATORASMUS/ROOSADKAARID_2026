import { siFacebook, siInstagram } from 'simple-icons';
import { createIcons, Mail, Ticket } from 'lucide';
import { content } from './content';

export function brandMark() {
  return `<span class="wordmark__sign" aria-hidden="true"><span>R</span><img src="${content.brand.logo}" alt="" width="56" height="38" /><span>K</span></span>`;
}

export function socialIcon(name: 'instagram' | 'facebook') {
  const icon = name === 'instagram' ? siInstagram : siFacebook;
  return `<svg class="social-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d="${icon.path}"></path></svg>`;
}

export function initializeIcons() {
  createIcons({ icons: { Mail, Ticket }, attrs: { width: 18, height: 18, 'stroke-width': 1.5, 'aria-hidden': 'true' } });
}
