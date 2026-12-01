/* Section 03 — the photograph moves independently of the stationary veil and typography. */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);

  const section = document.querySelector('[data-section-03]');
  if (section) {
    const media = gsap.matchMedia();

    media.add({
      mobile: '(max-width: 47.9375rem)',
      desktop: '(min-width: 48rem)',
      reduced: '(prefers-reduced-motion: reduce)'
    }, (context) => {
      if (context.conditions.reduced) return;

      const mobile = context.conditions.mobile;
      const photo = section.querySelector('[data-section-03-photo]');
      const eyebrow = section.querySelector('[data-section-03-eyebrow-text]');
      const lines = gsap.utils.toArray('[data-section-03-line]', section);
      const signature = section.querySelector('[data-section-03-signature-text]');
      const text = [eyebrow, ...lines, signature];

      // The image overscans its frame by 12% per edge (9% on mobile).
      // Its maximum translation stays below that margin: no exposed edges at either end.
      const travel = () => section.clientHeight * (mobile ? .065 : .085);
      const parallax = gsap.fromTo(photo,
        { y: () => travel() },
        {
          y: () => -travel(),
          ease: 'none',
          scrollTrigger: {
            id: 'section-03-parallax',
            trigger: section,
            start: 'top bottom',
            // A shorter final section cannot reach viewport top at the end of the page.
            end: 'bottom bottom',
            scrub: mobile ? .45 : .65,
            invalidateOnRefresh: true
          }
        }
      );

      const entrance = gsap.timeline({
        scrollTrigger: {
          id: 'section-03-entrance',
          trigger: section,
          start: 'top 72%',
          toggleActions: 'play none none none'
        },
        onComplete: () => gsap.set(text, { clearProps: 'transform,opacity' })
      });

      entrance
        .fromTo(eyebrow, { yPercent: 90, opacity: .65 }, { yPercent: 0, opacity: 1, duration: .85, ease: 'power3.out' }, 0)
        .fromTo(lines, { yPercent: 105 }, { yPercent: 0, duration: 1.1, stagger: .13, ease: 'power3.out' }, .18)
        .fromTo(signature, { yPercent: 110, opacity: .6 }, { yPercent: 0, opacity: 1, duration: .8, ease: 'power2.out' }, .68);

      return () => {
        parallax.kill();
        entrance.kill();
        gsap.set(photo, { clearProps: 'transform' });
        gsap.set(text, { clearProps: 'transform,opacity' });
      };
    });
  }
}