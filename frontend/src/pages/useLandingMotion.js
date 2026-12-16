import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

export default function useLandingMotion(root) {
  useLayoutEffect(() => {
    const media = gsap.matchMedia(root);
    media.add('(prefers-reduced-motion: no-preference)', () => {
      // The ticker drives both engines. Leave touch gestures and nested menus native.
      const lenis = new Lenis({
        autoRaf: false, smoothWheel: true, lerp: 0.115,
        stopInertiaOnNavigate: true,
      });
      const tick = seconds => lenis.raf(seconds * 1000);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tick);

      const container = root.current;
      function followAnchor(event) {
        const link = event.target.closest('a[href^="#"]');
        if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        const target = document.getElementById(link.hash.slice(1));
        if (!target) return;
        event.preventDefault();
        lenis.reset();
        if (location.hash !== link.hash) history.pushState(history.state, '', link.hash);
        lenis.scrollTo(target, { onComplete: () => target.focus({ preventScroll: true }) });
      }
      container.addEventListener('click', followAnchor);
      const select = gsap.utils.selector(root);
      const draw = (selector, options) => {
        const path = select(selector)[0];
        if (!path) return;
        const length = path.getTotalLength();
        gsap.fromTo(path, { strokeDasharray: length, strokeDashoffset: length },
          { strokeDashoffset: 0, ...options });
      };

      gsap.to('.ml-progress', {
        scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true },
      });
      gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.75 } })
        .from('.ml-hero .ml-label, .ml-hero h1 > span', { y: 35, opacity: 0, stagger: 0.09 })
        .from('.ml-hero p, .ml-hero form, .ml-discover', { y: 18, opacity: 0, stagger: 0.07 }, 0.25);
      draw('.ml-hero h1 path', { duration: 1, delay: 0.45, ease: 'power2.inOut' });

      gsap.to('.ml-mural', {
        yPercent: 12, scale: 1.06, transformOrigin: '70% 30%', ease: 'none',
        scrollTrigger: { trigger: '.ml-hero', start: 'top top', end: 'bottom top', scrub: true },
      });
      const onScroll = (trigger, start = 'top 88%', end = 'center 52%') => ({
        trigger, start, end, scrub: 0.35,
      });
      const routes = select('.ml-routes path');
      const atlas = gsap.timeline({ scrollTrigger: onScroll('.ml-atlas', 'top 88%', 'center 56%') });
      routes.forEach((path, i) => {
        const length = path.getTotalLength();
        atlas.fromTo(path, { strokeDasharray: length, strokeDashoffset: length },
          { strokeDashoffset: 0, duration: 1, ease: 'none' }, i * 0.2);
      });
      atlas.from('.ml-pin', { scale: 0.65, stagger: 0.11, duration: 0.5, ease: 'back.out(2)' }, 0);
      gsap.fromTo('.ml-phone', { rotation: 22, yPercent: 9 }, {
        rotation: -2, yPercent: -3, ease: 'none',
        scrollTrigger: onScroll('.ml-stage', 'top bottom', 'bottom 30%'),
      });
      gsap.from('.ml-rings circle', {
        scale: 0.45, transformOrigin: '50% 50%', stagger: 0.12,
        scrollTrigger: onScroll('.ml-stage'),
      });
      draw('.ml-rings path', { ease: 'none', scrollTrigger: onScroll('.ml-stage') });
      /* Révélations au scroll : tout élément [data-reveal] monte en fondu
         une seule fois. Les groupes (.ml-sim-steps, .ml-faq details) ont
         leur propre stagger ci-dessous. */
      select('[data-reveal]').forEach(el => {
        gsap.from(el, {
          y: 36, opacity: 0, duration: 0.85, ease: 'power3.out',
          delay: parseFloat(el.dataset.revealDelay || 0),
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
      });
      gsap.from('.ml-sim-steps li', {
        x: -26, opacity: 0, stagger: 0.12, duration: 0.6, ease: 'power3.out',
        scrollTrigger: { trigger: '.ml-sim-steps', start: 'top 88%', once: true },
      });
      gsap.from('.ml-faq details', {
        y: 24, opacity: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out',
        scrollTrigger: { trigger: '.ml-faq', start: 'top 78%', once: true },
      });
      /* Point lumineux qui voyage le long de la route principale de l’atlas. */
      const dot = select('#ml-route-dot')[0];
      if (dot) {
        gsap.set(dot, { autoAlpha: 1 });
        gsap.to(dot, {
          ease: 'none', duration: 7, repeat: -1, yoyo: true,
          motionPath: { path: '#ml-route-main', align: '#ml-route-main', alignOrigin: [0.5, 0.5], start: 0, end: 1 },
          scrollTrigger: {
            trigger: '.ml-atlas', start: 'top bottom', end: 'bottom top',
            toggleActions: 'play pause resume pause',
          },
        });
      }
      /* Flottement doux du téléphone (le scrub contrôle rotation/yPercent). */
      gsap.to('.ml-phone', {
        y: 10, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1,
        scrollTrigger: {
          trigger: '.ml-stage', start: 'top bottom', end: 'bottom top',
          toggleActions: 'play pause resume pause',
        },
      });
      gsap.from('.ml-box', {
        rotation: -24, xPercent: -30, scale: .65, ease: 'power2.out',
        scrollTrigger: onScroll('.ml-scanner', 'top bottom', 'center 58%'),
      });
      gsap.from('.ml-cast .avatar', {
        x: i => (2 - i) * 65, rotation: i => (i - 2) * 25, scale: 0.6, ease: 'power2.out',
        scrollTrigger: onScroll('.ml-cta', 'top 93%', 'top 48%'),
      });
      const observer = new ResizeObserver(() => ScrollTrigger.refresh());
      observer.observe(container);

      let active = true;
      document.fonts.ready.then(() => { if (active) ScrollTrigger.refresh(); });
      return () => {
        observer.disconnect();
        active = false;
        gsap.ticker.remove(tick);
        container.removeEventListener('click', followAnchor);
        lenis.destroy();
      };
    });
    return () => media.revert();
  }, [root]);
}
