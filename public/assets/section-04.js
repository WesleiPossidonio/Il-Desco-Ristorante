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
      const panels = find('[data-menu-panel]');
      const verticals = context.conditions.desktop ? find('[data-menu-vertical]') : [];
      const horizontal = section.querySelector('[data-menu-horizontal]');
      const thirdHeading = section.querySelector('[data-menu-third-heading]');
      const dishes = find('[data-menu-third-dishes] > div');
      const thirdFooter = section.querySelector('[data-menu-third-footer]');
      const action = section.querySelector('[data-menu-action]');
      const texture = section.querySelector('[data-menu-texture]');
      const animated = [...introLines, ...introDetails, ...panels, ...verticals, horizontal, thirdHeading, ...dishes, thirdFooter, action, texture];

      const intro = gsap.timeline({
        scrollTrigger: { trigger: section, start: 'top 75%', toggleActions: 'play none none none' }
      });
      intro.fromTo(texture, { opacity: 0 }, { opacity: .4, duration: 1.3, ease: 'power2.out' }, 0)
        .fromTo(introLines, { yPercent: 105 }, { yPercent: 0, duration: 1.05, stagger: .12, ease: 'power3.out' }, .12)
        .fromTo(introDetails, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .72, stagger: .12, ease: 'power2.out' }, .46);

      const first = gsap.timeline({
        scrollTrigger: { trigger: section.querySelector('[data-menu-grid]'), start: 'top 82%', toggleActions: 'play none none none' }
      });
      first.fromTo(panels, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .85, stagger: .14, ease: 'power3.out' }, 0);
      if (verticals.length) {
        first.fromTo(verticals, { scaleY: 0, transformOrigin: 'center center' }, { scaleY: 1, duration: .9, stagger: .13, ease: 'power3.out' }, .25);
      }

      const third = gsap.timeline({
        scrollTrigger: { trigger: section.querySelector('[data-menu-third]'), start: 'top 80%', toggleActions: 'play none none none' }
      });
      third.fromTo(horizontal, { scaleX: 0, transformOrigin: 'center center' }, { scaleX: 1, duration: .85, ease: 'power3.out' }, 0)
        .fromTo(thirdHeading, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .85, ease: 'power3.out' }, .22)
        .fromTo(dishes, { x: 14, opacity: 0 }, { x: 0, opacity: 1, duration: .72, stagger: .12, ease: 'power2.out' }, .48)
        .fromTo(thirdFooter, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'power2.out' }, .84);

      const cta = gsap.fromTo(action, { y: 14, opacity: 0 }, {
        y: 0, opacity: 1, duration: .7, ease: 'power2.out',
        scrollTrigger: { trigger: action, start: 'top 90%', toggleActions: 'play none none none' }
      });

      return () => {
        intro.kill();
        first.kill();
        third.kill();
        cta.kill();
        gsap.set(animated, { clearProps: 'transform,opacity' });
      };
    });
  }
}