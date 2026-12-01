/* Section 05 — the approved two-row photographic mosaic; no hidden content without JS. */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);

  const gallery = document.querySelector('[data-section-05]');
  if (gallery) {
    const media = gsap.matchMedia();
    media.add({
      desktop: '(min-width: 64rem)',
      laptop: '(min-width: 48rem)',
      mobile: '(max-width: 47.999rem)',
      reduced: '(prefers-reduced-motion: reduce)'
    }, ({ conditions }) => {
      if (conditions.reduced) return;

      const tiles = gsap.utils.toArray('[data-gallery-tile]', gallery)
        .filter((tile) => getComputedStyle(tile).display !== 'none');
      const columns = conditions.desktop ? 6 : conditions.laptop ? 4 : 3;
      const rows = Array.from(
        { length: Math.ceil(tiles.length / columns) },
        (_, index) => tiles.slice(index * columns, (index + 1) * columns)
      );

      const timelines = rows.map((row, index) => {
        const curtains = row.map((tile) => tile.querySelector('[data-gallery-curtain]'));
        const photos = row.map((tile) => tile.querySelector('img'));
        const timeline = gsap.timeline({ paused: true,
          onComplete: () => {
            curtains.forEach((curtain) => { curtain.style.display = 'none'; });
            gsap.set(photos, { clearProps: 'transform' });
          }
        });

        timeline.fromTo(curtains, { scaleX: 1 }, {
          scaleX: 0, duration: .78, stagger: .055, ease: 'power3.inOut'
        }, 0)
          .fromTo(photos, { scale: 1.02 }, {
            scale: 1, duration: .98, stagger: .055, ease: 'power2.out'
          }, 0);

        // No covering layer is added until the row enters the viewport:
        // a direct scroll, slow connection or absent JavaScript never hides the photos.
        const trigger = ScrollTrigger.create({
            id: `section-05-row-${index + 1}`,
            trigger: row[0],
            start: 'top 94%',
            once: true,
            onEnter: () => {
              curtains.forEach((curtain) => { curtain.style.display = 'block'; });
              timeline.play(0);
            }
          });
        return { timeline, trigger };
      });

      return () => {
        timelines.forEach(({ timeline, trigger }) => { trigger.kill(); timeline.kill(); });
        gallery.querySelectorAll('[data-gallery-tile]').forEach((tile) => {
          const curtain = tile.querySelector('[data-gallery-curtain]');
          curtain.style.display = 'none';
          gsap.set([curtain, tile.querySelector('img')], { clearProps: 'transform' });
        });
      };
    });
  }
}