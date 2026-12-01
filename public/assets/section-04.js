/* Section 04 — editorial entrances; all content remains visible without JavaScript. */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);

  const section = document.querySelector('[data-section-04]');
  if (section) {
    const media = gsap.matchMedia();
    media.add({ reduced: '(prefers-reduced-motion: reduce)', desktop: '(min-width: 80rem)' }, (context) => {
      if (context.conditions.reduced) return;

      const find = (selector) => gsap.utils.toArray(selector, section);
      const introLines = find('[data-menu-title-line]');
      const introDetails = find('[data-menu-intro-detail]');
      const aperitivo = section.querySelector('[data-menu-aperitivo]');
      const divider = section.querySelector('[data-menu-divider]');
      const panels = find('[data-menu-panel]');
      const action = section.querySelector('[data-menu-action]');
      const texture = section.querySelector('[data-menu-texture]');
      const animated = [...introLines, ...introDetails, aperitivo, divider, ...panels, action, texture];

      const intro = gsap.timeline({
        scrollTrigger: { trigger: section, start: 'top 75%', toggleActions: 'play none none none' }
      });
      intro.fromTo(texture, { opacity: 0 }, { opacity: .4, duration: 1.3, ease: 'power2.out' }, 0)
        .fromTo(introLines, { yPercent: 105 }, { yPercent: 0, duration: 1.05, stagger: .12, ease: 'power3.out' }, .12)
        .fromTo(introDetails, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .72, stagger: .12, ease: 'power2.out' }, .46);

      const welcome = gsap.timeline({
        scrollTrigger: { trigger: aperitivo, start: 'top 82%', toggleActions: 'play none none none' }
      });
      welcome.fromTo(aperitivo, { y: 18, opacity: .6 }, { y: 0, opacity: 1, duration: .8, ease: 'power3.out' }, 0)
        .fromTo(divider, { scaleX: 0, transformOrigin: 'center center' }, { scaleX: 1, duration: .85, ease: 'power3.out' }, .28);

      const offers = gsap.timeline({
        scrollTrigger: { trigger: section.querySelector('[data-menu-offers]'), start: 'top 82%', toggleActions: 'play none none none' }
      });
      offers.fromTo(panels, { y: 18, opacity: .65 }, { y: 0, opacity: 1, duration: .8, stagger: .12, ease: 'power3.out' });

      const cta = gsap.fromTo(action, { y: 14, opacity: 0 }, {
        y: 0, opacity: 1, duration: .7, ease: 'power2.out',
        scrollTrigger: { trigger: action, start: 'top 90%', toggleActions: 'play none none none' }
      });

      return () => {
        intro.kill();
        welcome.kill();
        offers.kill();
        cta.kill();
        gsap.set(animated, { clearProps: 'transform,opacity' });
      };
    });
  }
}