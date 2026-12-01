/* Section 06 — the room opens after the mosaic; content stays visible without JS. */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);

  const ambiente = document.querySelector('[data-section-06]');
  if (ambiente) {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const curtain = ambiente.querySelector('[data-ambiente-curtain]');
      const photo = ambiente.querySelector('[data-ambiente-photo]');
      const lines = gsap.utils.toArray('[data-ambiente-line]', ambiente);
      const caption = ambiente.querySelector('[data-ambiente-caption]');
      const copy = gsap.utils.toArray('[data-ambiente-copy] p', ambiente);
      const link = ambiente.querySelector('[data-ambiente-link]');

      const timeline = gsap.timeline({ paused: true, onComplete: () => {
        curtain.style.display = 'none';
        gsap.set(photo, { clearProps: 'transform' });
      } });
      timeline.fromTo(curtain, { scaleX: 1 }, { scaleX: 0, duration: 1.18, ease: 'power3.inOut' }, 0)
        .fromTo(photo, { scale: 1.035 }, { scale: 1, duration: 1.38, ease: 'power2.out' }, 0)
        .fromTo(lines, { yPercent: 105 }, { yPercent: 0, duration: 1, stagger: .14, ease: 'power3.out' }, .2)
        .fromTo(copy, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .7, stagger: .11, ease: 'power2.out' }, .65)
        .fromTo(caption, { opacity: 0 }, { opacity: 1, duration: .58, ease: 'power2.out' }, .78)
        .fromTo(link, { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power2.out' }, 1.04);

      const trigger = ScrollTrigger.create({
        id: 'section-06-ambiente', trigger: ambiente, start: 'top 80%', once: true,
        onEnter: () => {
          curtain.style.display = 'block';
          timeline.play(0);
        }
      });

      return () => {
        trigger.kill();
        timeline.kill();
        curtain.style.display = 'none';
        gsap.set([curtain, photo, ...lines, ...copy, caption, link], { clearProps: 'transform,opacity' });
      };
    });
  }
}