import { content } from './content';
import { brandMark, socialIcon } from './ui';

const { event, sections, links } = content;
const currency = new Intl.NumberFormat('et-EE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

function ticketMarkup(ticket: typeof content.tickets[number]) {
  return `
    <article class="fashion-ticket fashion-ticket--${ticket.style}" aria-labelledby="ticket-${ticket.id}">
      <span class="fashion-ticket__punch" aria-hidden="true"></span>
      <span class="fashion-ticket__event">${sections.ticketEvent}</span>
      <div class="fashion-ticket__heading">
        <h3 id="ticket-${ticket.id}">${ticket.name}</h3>
        <div class="fashion-ticket__price">${currency.format(ticket.price)}${ticket.minimumPrice ? '<span>+</span>' : ''}</div>
      </div>
      ${ticket.minimumPrice ? `<p class="fashion-ticket__minimum">${sections.ticketMinimum}</p>` : ''}
      ${ticket.description ? `<details class="ticket-details" ${ticket.minimumPrice ? 'open' : ''}><summary>${sections.ticketDetails}</summary><p>${ticket.description}</p></details>` : ''}
      <div class="fashion-ticket__tear">
        <a href="${links.tickets}?ticket=${ticket.id}" data-ticket-link target="_blank" rel="noopener noreferrer" aria-label="${sections.ticketPurchase}: ${ticket.name}">${sections.ticketPurchase}</a>
        <span class="ticket-barcode" aria-hidden="true"></span>
      </div>
    </article>
  `;
}

function cutMarkup(tone: string) {
  return `<div class="section-cut section-cut--${tone}" aria-hidden="true">${Array.from({ length: 5 }, (_, i) => `<span data-cut-strip="${i}"></span>`).join('')}</div>`;
}

function highlightStatement(text: string) {
  const phrase = sections.highlightedPhrase;
  return text.replace(phrase, `<span class="theme-statement__large">${phrase}</span>`);
}

export function pageSections() {
  return `
    <nav class="chapter-nav" aria-label="${sections.navLabel}">
      <a class="chapter-nav__brand" href="#avaleht" aria-label="${sections.footerTop}">${brandMark()}</a>
      <div class="chapter-nav__links">${content.navigation.map(link => `<a href="${link.href}">${link.label}</a>`).join('')}</div>
    </nav>

    <section class="theme-section section" id="teema" aria-labelledby="theme-title">
      <div class="section-eyebrow"><span>${sections.themeLabel}</span><span>${sections.themeYear}</span></div>
      <h2 class="theme-title" id="theme-title"><span class="theme-title__word" data-text="${event.theme}" data-glitch-text="${event.theme}">${event.theme}</span><span class="theme-title__slash" aria-hidden="true">/</span></h2>
      <div class="theme-intro theme-copy">
        <p>${content.theme[0]}</p>
        <p>${content.theme[1]}</p>
      </div>
      <div class="theme-break">
        <canvas class="fabric-print" aria-hidden="true"></canvas>
        <p class="theme-statement theme-copy">${highlightStatement(content.theme[2])}</p>
      </div>
      <p class="theme-outro theme-copy">${content.theme[3]}</p>
    </section>

    <section class="tickets-section section" id="piletid" aria-labelledby="tickets-title">
      ${cutMarkup('violet')}
      <header class="tickets-header">
        <h2 id="tickets-title">${sections.ticketTitle}<span aria-hidden="true">/</span></h2>
        <p>${sections.ticketSubtitle}</p>
      </header>
      <div class="ticket-objects">
        <div class="ticket-pair">${content.tickets.slice(0, 2).map(ticketMarkup).join('')}</div>
        ${ticketMarkup(content.tickets[2])}
        ${ticketMarkup(content.tickets[3])}
      </div>
      <a class="checkout-fallback" href="${links.tickets}" target="_blank" rel="noopener noreferrer">${sections.ticketFallback}</a>
    </section>

    <section class="film-section section" id="film" aria-labelledby="film-title">
      ${cutMarkup('black')}
      <header class="film-heading"><h2 id="film-title">${sections.filmTitle}</h2><span>${sections.filmYear}</span></header>
      <div class="movie-screen" data-state="idle" style="--film-ratio: ${content.film.width} / ${content.film.height}">
        <video class="aftermovie" controls playsinline preload="none" poster="${content.film.poster}" aria-label="${sections.filmLabel}">
          <source data-src="${content.film.source}" type="video/mp4" />
        </video>
        <div class="movie-cover">
          <img src="${content.film.poster}" alt="" loading="lazy" width="${content.film.width}" height="${content.film.height}" />
          <span class="movie-cover__scan" aria-hidden="true"></span>
          <button class="movie-play" type="button"><span>${sections.filmPlay}</span><span class="movie-play__symbol" aria-hidden="true"></span></button>
        </div>
      </div>
      <div class="movie-error" hidden role="status"><p>${sections.filmError}</p><a href="${content.film.source}" target="_blank" rel="noopener noreferrer">${sections.filmDownload}</a></div>
      <div class="film-caption"><span>${sections.filmLabel}</span><span>${event.name}</span></div>
    </section>

    <section class="sponsors-section section" id="toetajad" aria-labelledby="sponsors-title">
      <div class="section-eyebrow"><span>${sections.sponsorLabel}</span><span>${event.year}</span></div>
      <h2 id="sponsors-title">${sections.sponsorTitle}</h2>
      <div class="sponsor-wall">
        ${content.sponsors.map(sponsor => `
          <div class="sponsor">
            ${sponsor.logo ? `<img class="${'treatment' in sponsor && sponsor.treatment === 'tonal' ? 'sponsor__tonal' : ''}" src="${sponsor.logo}" alt="${sponsor.name}" loading="lazy" decoding="async" />` : `<span class="sponsor__placeholder">${sponsor.name}<small>${sections.missingLogo}</small></span>`}
          </div>
        `).join('')}
      </div>
    </section>

    <footer class="site-footer section" id="kontakt">
      ${cutMarkup('pink')}
      <div class="footer-date"><time datetime="${event.startsAt}">${event.shortDate}</time><span>${event.theme}</span></div>
      <h2>${event.name.split(' ').join('<br>')}<span>${event.year}</span></h2>
      <div class="footer-information">
        <div><h3>${sections.footerPlace}</h3><a href="${links.directions}" target="_blank" rel="noopener noreferrer">${event.venue}</a><p>${event.address}</p></div>
        <div><h3>${sections.footerTime}</h3><p>${sections.footerDay}, ${event.date}<br>${event.time}</p></div>
        <div><h3>${sections.footerContact}</h3><a href="mailto:${event.email}">${event.email}</a><a class="contact-button" href="mailto:${event.email}"><i data-lucide="mail" aria-hidden="true"></i><span>${content.hero.contact}</span></a></div>
        <div><h3>${sections.footerSocial}</h3><a class="footer-social-link" href="${links.instagram}" target="_blank" rel="noopener noreferrer">${socialIcon('instagram')}<span>${sections.instagram}</span></a><a class="footer-social-link" href="${links.facebook}" target="_blank" rel="noopener noreferrer">${socialIcon('facebook')}<span>${sections.facebook}</span></a><a class="footer-social-link" href="${links.tickets}" target="_blank" rel="noopener noreferrer"><i data-lucide="ticket" aria-hidden="true"></i><span>${sections.fienta}</span></a></div>
      </div>
      <div class="footer-colophon"><span>© ${sections.footerCopyright}</span><a href="#avaleht">${sections.footerTop}</a></div>
    </footer>
  `;
}
