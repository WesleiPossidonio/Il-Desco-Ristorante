/* The header remains centered and fixed; its background responds to ordinary page scroll. */
const siteHeader = document.querySelector('.site-header');
const updateHeader = () => siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

/* Motion is progressive enhancement: the static hero remains usable without GSAP. */
if (window.gsap) {
  const mm = gsap.matchMedia();

  mm.add({
    desktop: '(min-width: 48rem)',
    mobile: '(max-width: 47.9375rem)',
    reduced: '(prefers-reduced-motion: reduce)'
  }, (context) => {
    if (context.conditions.reduced) return;

    const photo = document.querySelector('[data-photo]');
    const frame = document.querySelector('[data-photo-frame]');
    const brand = document.querySelector('[data-brand]');
    const kicker = document.querySelector('[data-kicker]');
    const lines = gsap.utils.toArray('[data-title-line]');
    const copy = document.querySelector('[data-copy]');
    const actions = document.querySelector('[data-actions]');
    const mobile = context.conditions.mobile;

    const timeline = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => gsap.set([photo, frame, brand, kicker, ...lines, copy, actions], { clearProps: 'transform,opacity,clipPath' })
    });

    timeline
      .fromTo(frame, { clipPath: 'inset(0 0 90% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .85, ease: 'power3.inOut' }, 0)
      .fromTo(photo, { scale: mobile ? 1.08 : 1.06, yPercent: -2 }, { scale: 1, yPercent: 0, duration: 1.25, ease: 'power2.out' }, 0)
      .fromTo(brand, { y: -10, opacity: .4 }, { y: 0, opacity: 1, duration: .55 }, .05)
      .fromTo(kicker, { y: 10, opacity: .4 }, { y: 0, opacity: 1, duration: .5 }, .15)
      .fromTo(lines, { yPercent: 75, opacity: .6 }, { yPercent: 0, opacity: 1, duration: mobile ? .7 : .8, stagger: .09 }, .22)
      .fromTo(copy, { y: 10, opacity: .5 }, { y: 0, opacity: 1, duration: .55 }, .45)
      .fromTo(actions, { y: 6 }, { y: 0, duration: .4 }, .6);

    return () => timeline.kill();
  });
}