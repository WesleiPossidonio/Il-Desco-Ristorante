/* Section 07 — quiet editorial close. All text and the WhatsApp link work without JavaScript. */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);

  const finale = document.querySelector('[data-section-07]');
  const footer = document.querySelector('[data-finale-footer]');

  if (finale && footer) {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const rule = finale.querySelector('[data-finale-rule]');
      const lines = gsap.utils.toArray('[data-finale-line]', finale);
      const copy = finale.querySelector('[data-finale-copy]');
      const festivities = finale.querySelector('[data-finale-feste]');
      const proposals = gsap.utils.toArray('[data-finale-proposta]', finale);
      const cta = finale.querySelector('[data-finale-cta]');
      const signature = finale.querySelector('[data-finale-signature]');
      const footerItems = gsap.utils.toArray('[data-finale-footer-item]', footer);

      // Construct the timeline only after entry: before then, the CTA remains usable.
      let timeline;
      const trigger = ScrollTrigger.create({
        id: 'section-07-finale',
        trigger: finale,
        start: 'top 80%',
        once: true,
        onEnter: () => {
          timeline = gsap.timeline();
          timeline.fromTo(rule, { scaleX: 0, transformOrigin: 'center center' },
            { scaleX: 1, duration: .65, ease: 'power2.out' }, 0)
            .fromTo(lines, { yPercent: 105 },
              { yPercent: 0, duration: .88, stagger: .09, ease: 'power3.out' }, .12)
            .fromTo(copy, { opacity: .7, y: 10 },
              { opacity: 1, y: 0, duration: .62, ease: 'power2.out' }, .52)
            .fromTo(festivities, { opacity: .7, y: 12 },
              { opacity: 1, y: 0, duration: .7, ease: 'power2.out' }, .68)
            .fromTo(proposals, { x: 10, opacity: .7 },
              { x: 0, opacity: 1, duration: .6, stagger: .1, ease: 'power2.out' }, .84)
            .fromTo(cta, { opacity: .7, y: 8 },
              { opacity: 1, y: 0, duration: .5, ease: 'power2.out' }, 1.03)
            .fromTo(signature, { opacity: 0 },
              { opacity: 1, duration: .48, ease: 'power2.out' }, 1.18);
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
        gsap.set([rule, ...lines, copy, festivities, ...proposals, cta, signature, ...footerItems],
          { clearProps: 'transform,opacity,transformOrigin' });
      };
    });
  }
}