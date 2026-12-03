/* Section 02 — an editorial image pair followed by the invitation. The HTML is complete without motion. */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);

  const section = document.querySelector('[data-section-02]');
  if (section) {
    const media = gsap.matchMedia();

    media.add({
      desktop: '(min-width: 56.3125rem)',
      mobile: '(max-width: 56.25rem)',
      reduced: '(prefers-reduced-motion: reduce)'
    }, (context) => {
      if (context.conditions.reduced) return;

      const mobile = context.conditions.mobile;
      const texture = section.querySelector('[data-section-02-texture]');
      const mainPhoto = section.querySelector('[data-section-02-main-photo]');
      const smallPhoto = section.querySelector('[data-section-02-small-photo]');
      const lines = gsap.utils.toArray('[data-section-02-line]', section);
      const eyebrow = section.querySelector('[data-section-02-eyebrow]');
      const rule = section.querySelector('[data-section-02-rule]');
      const copy = section.querySelector('[data-section-02-copy]');
      const action = section.querySelector('[data-section-02-action]');
      const targets = [texture, mainPhoto, smallPhoto, eyebrow, rule, ...lines, copy, action];

      const timeline = gsap.timeline({
        scrollTrigger: {
          id: 'section-02-entrance',
          trigger: section,
          start: mobile ? 'top 88%' : 'top 74%',
          toggleActions: 'play none none none'
        },
        defaults: { ease: 'power3.out' },
        onComplete: () => gsap.set(targets, { clearProps: 'transform,transformOrigin,opacity' })
      });

      // Keep both photographs fully visible even before ScrollTrigger starts (and during lazy loading).
      timeline
        .fromTo(texture, { y: mobile ? 8 : 24 }, { y: 0, duration: 1.1, ease: 'power2.out' }, 0)
        .fromTo(mainPhoto, { scale: 1.06 }, { scale: 1, duration: 1.4, ease: 'power2.out' }, 0)
        .fromTo(smallPhoto, { scale: 1.08 }, { scale: 1, duration: 1.1, ease: 'power2.out' }, .2);

      if (!mobile) {
        timeline
          .fromTo(eyebrow, { y: 12 }, { y: 0, duration: .65 }, .28)
          .fromTo(rule, { scaleX: 0, transformOrigin: 'left center' }, { scaleX: 1, duration: .65 }, .28)
          .fromTo(lines, { yPercent: 105 }, { yPercent: 0, duration: .85, stagger: .11 }, .38)
          .fromTo(copy, { y: 16 }, { y: 0, duration: .8 }, .67)
          .fromTo(action, { y: 12 }, { y: 0, duration: .65 }, .86);
      }

      return () => {
        timeline.kill();
        gsap.set(targets, { clearProps: 'transform,transformOrigin,opacity' });
      };
    });
  }
}

// Keep the native anchor as the no-JS and reduced-motion fallback.
const menuLink = document.querySelector('a[href="#menu-di-natale"]');
const menuSection = document.getElementById('menu-di-natale');
if (menuLink && menuSection) {
  menuLink.addEventListener('click', (event) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || event.defaultPrevented) return;
    event.preventDefault();
    if (window.location.hash !== menuLink.hash) history.pushState(null, '', menuLink.hash);
    menuSection.focus({ preventScroll: true });
    menuSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}