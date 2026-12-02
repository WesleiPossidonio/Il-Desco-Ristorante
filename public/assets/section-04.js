/* Section 04 — editorial entrances; all content remains visible without JavaScript. */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);

  const section = document.querySelector('[data-section-04]');
  if (section) {
    const media = gsap.matchMedia();
    media.add({ all: 'all', reduced: '(prefers-reduced-motion: reduce)', desktop: '(min-width: 64rem)' }, (context) => {
      if (context.conditions.reduced) return;

      const find = (selector) => gsap.utils.toArray(selector, section);
      const introLines = find('[data-menu-title-line]');
      const introDetails = find('[data-menu-intro-detail]');
      const aperitivo = section.querySelector('[data-menu-aperitivo]');
      const panels = find('[data-menu-panel]');
      const action = section.querySelector('[data-menu-action]');
      const animated = [...introLines, ...introDetails, aperitivo, ...panels, action];

      const intro = gsap.timeline({
        scrollTrigger: { trigger: section, start: 'top 75%', toggleActions: 'play none none none' }
      });
      intro.fromTo(introLines, { yPercent: 35 }, { yPercent: 0, duration: .8, stagger: .08, ease: 'power3.out' }, 0)
        .fromTo(introDetails, { y: 8, opacity: .7 }, { y: 0, opacity: 1, duration: .55, ease: 'power2.out' }, .12);

      const welcome = gsap.timeline({
        scrollTrigger: { trigger: aperitivo, start: 'top 82%', toggleActions: 'play none none none' }
      });
      welcome.fromTo(aperitivo, { y: 8, opacity: .75 }, { y: 0, opacity: 1, duration: .55, ease: 'power3.out' });

      let offers;
      if (context.conditions.desktop) {
        offers = gsap.timeline({
          scrollTrigger: { trigger: section.querySelector('[data-menu-offers]'), start: 'top 82%', toggleActions: 'play none none none' }
        });
        offers.fromTo(panels, { y: 10, opacity: .8 }, { y: 0, opacity: 1, duration: .6, stagger: .07, ease: 'power3.out' });
      }

      const cta = gsap.fromTo(action, { y: 8, opacity: .8 }, {
        y: 0, opacity: 1, duration: .55, ease: 'power2.out',
        scrollTrigger: { trigger: action, start: 'top 90%', toggleActions: 'play none none none' }
      });

      return () => {
        intro.kill();
        welcome.kill();
        offers?.kill();
        cta.kill();
        gsap.set(animated, { clearProps: 'transform,opacity' });
      };
    });
  }
}