/* Section 07 — quiet editorial close. Original documents remain reachable without JavaScript. */
const menuDialog = document.querySelector('[data-finale-dialog]');
if (menuDialog && typeof menuDialog.showModal === 'function') {
  const image = menuDialog.querySelector('[data-finale-image]');
  const title = menuDialog.querySelector('[data-finale-dialog-title]');
  const original = menuDialog.querySelector('[data-finale-original]');
  const download = menuDialog.querySelector('[data-finale-download]');
  const zoom = menuDialog.querySelector('[data-finale-zoom]');
  const scroller = menuDialog.querySelector('[data-finale-scroll]');
  const error = menuDialog.querySelector('[data-finale-error]');
  const close = menuDialog.querySelector('[data-finale-close]');
  const previews = document.querySelectorAll('[data-finale-preview]');
  let opener;
  let scrollPosition;

  previews.forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    if (menuDialog.open) return;
    opener = link;
    scrollPosition = window.scrollY;
    title.textContent = link.dataset.title;
    image.alt = link.dataset.title + ' — documento originale';
    image.removeAttribute('src');
    image.hidden = false;
    error.hidden = true;
    original.href = link.href;
    download.href = link.dataset.pdf;
    zoom.setAttribute('aria-pressed', 'false');
    zoom.textContent = 'Ingrandisci';
    image.classList.remove('is-zoomed');
    scroller.scrollTo(0, 0);
    menuDialog.showModal();
    close.focus();
    // The menu image is requested only after the visitor opens the viewer.
    image.src = link.href;
  }));

  image.addEventListener('error', () => { image.hidden = true; error.hidden = false; });
  zoom.addEventListener('click', () => {
    const enlarged = image.classList.toggle('is-zoomed');
    zoom.setAttribute('aria-pressed', String(enlarged));
    zoom.textContent = enlarged ? 'Adatta alla finestra' : 'Ingrandisci';
    scroller.scrollTo(0, 0);
  });
  close.addEventListener('click', () => menuDialog.close());
  menuDialog.addEventListener('click', event => { if (event.target === menuDialog) menuDialog.close(); });
  menuDialog.addEventListener('close', () => {
    image.removeAttribute('src');
    image.classList.remove('is-zoomed');
    window.scrollTo(0, scrollPosition);
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });
}

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);

  const finale = document.querySelector('[data-section-07]');
  const footer = document.querySelector('[data-finale-footer]');

  if (finale && footer) {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const lines = gsap.utils.toArray('[data-finale-line]', finale);
      const copy = finale.querySelector('[data-finale-copy]');
      const festivities = finale.querySelector('[data-finale-feste]');
      const footerItems = gsap.utils.toArray('[data-finale-footer-item]', footer);

      // Construct the timeline only after entry so the document links remain usable.
      let timeline;
      const trigger = ScrollTrigger.create({
        id: 'section-07-finale',
        trigger: finale,
        start: 'top 80%',
        once: true,
        onEnter: () => {
          timeline = gsap.timeline();
          timeline.fromTo(lines, { yPercent: 35 },
            { yPercent: 0, duration: .72, stagger: .07, ease: 'power3.out' }, 0)
            .fromTo(copy, { opacity: .8, y: 8 },
              { opacity: 1, y: 0, duration: .5, ease: 'power2.out' }, .16)
            .fromTo(festivities, { opacity: .8, y: 8 },
              { opacity: 1, y: 0, duration: .5, ease: 'power2.out' }, .22);
        }
      });

      let footerTimeline;
      const footerTrigger = ScrollTrigger.create({
        id: 'section-07-footer',
        trigger: footer,
        start: 'top 97%',
        once: true,
        onEnter: () => {
          footerTimeline = gsap.fromTo(footerItems, { opacity: 0, y: 6 },
            { opacity: 1, y: 0, duration: .48, stagger: .055, ease: 'power2.out' });
        }
      });

      return () => {
        trigger.kill();
        footerTrigger.kill();
        timeline?.kill();
        footerTimeline?.kill();
        gsap.set([...lines, copy, festivities, ...footerItems],
          { clearProps: 'transform,opacity' });
      };
    });
  }
}