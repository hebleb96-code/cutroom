"use client";

import { useEffect, useRef, useState } from "react";

export function PageLoader() {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setGone(true), reduce ? 0 : 1200);
    return () => window.clearTimeout(timer);
  }, []);
  if (gone) return null;
  return (
    <div className="loader" aria-hidden="true">
      <div>
        <div className="wordmark">CUTROOM</div>
        <div className="loader-rail"><span /></div>
      </div>
    </div>
  );
}

export function HeroPhoto({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        node.style.transform = `translate3d(0, ${window.scrollY * 0.35}px, 0)`;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return (
    <div className="hero-photo-wrap" ref={ref}>
      <img className="hero-photo" src={src} alt={alt} />
    </div>
  );
}
