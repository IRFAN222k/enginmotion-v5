import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
gsap.registerPlugin(ScrollTrigger);
export function ScrollController({ input, onPercent }) {
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function setup() {
      input.current.reduced = media.matches;
      const lenis = new Lenis({ smoothWheel: !media.matches }),
        tick = (t) => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      lenis.on("scroll", ScrollTrigger.update);
      const t = { p: 0 };
      const tween = gsap.to(t, {
        p: 1,
        ease: "none",
        onUpdate: () => {
          input.current.progress = t.p;
          onPercent(Math.round(t.p * 100));
          input.current.invalidate?.();
        },
        scrollTrigger: {
          trigger: "main",
          start: "top top",
          end: "bottom bottom",
          scrub: media.matches ? true : 0.33,
        },
      });
      input.current.invalidate?.();
      return () => {
        tween.scrollTrigger.kill();
        tween.kill();
        lenis.destroy();
        gsap.ticker.remove(tick);
      };
    }
    let cleanup = setup();
    const change = () => {
      cleanup();
      cleanup = setup();
    };
    media.addEventListener("change", change);
    return () => {
      cleanup();
      media.removeEventListener("change", change);
    };
  }, [input, onPercent]);
  return null;
}
