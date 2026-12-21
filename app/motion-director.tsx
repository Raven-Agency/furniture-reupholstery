"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";
import { chapterSequence, chairDepth } from "./scene-motion";
import { startupEvent } from "./startup";

function expanders(scope: HTMLElement) {
  const running = new Map<HTMLDetailsElement, { tween: gsap.core.Tween; open: boolean; body: HTMLElement }>();
  function restore(details: HTMLDetailsElement, body: HTMLElement, open: boolean) {
    details.open = open;
    delete details.dataset.closing;
    delete details.dataset.expanding;
    body.inert = false;
    gsap.set(body, { clearProps: "height" });
    running.delete(details);
  }
  function toggle(event: MouseEvent) {
    const summary = event.target instanceof Element && event.target.closest<HTMLElement>("summary");
    const details = summary && summary.parentElement;
    if (!(details instanceof HTMLDetailsElement) || !details.matches(".faq-list details, .client-catalogue details, .extra-samples")) return;
    const body = details.querySelector<HTMLElement>(":scope > .details-body");
    if (!body) return;
    event.preventDefault();
    const previous = running.get(details);
    const open = !(previous?.open ?? details.open);
    const start = details.open ? body.getBoundingClientRect().height : 0;
    previous?.tween.kill();
    if (!open && body.contains(document.activeElement)) (summary as HTMLElement).focus({ preventScroll: true });
    details.open = true;
    if (open) delete details.dataset.closing;
    else details.dataset.closing = "true";
    body.inert = !open;
    details.dataset.expanding = "";
    gsap.set(body, { height: "auto" });
    const target = open ? body.getBoundingClientRect().height : 0;
    gsap.set(body, { height: start });
    const tween = gsap.to(body, { height: target, duration: open ? .27 : .22, ease: "power2.out",
      onComplete: () => { restore(details, body, open); ScrollTrigger.refresh(); } });
    running.set(details, { tween, open, body });
  }
  scope.addEventListener("click", toggle);
  return () => {
    scope.removeEventListener("click", toggle);
    for (const [details, { tween, body, open }] of running) { tween.kill(); restore(details, body, open); }
  };
}

function hoverArt(scope: HTMLElement) {
  const selectors = ".project-pair figure, .catalog-card, .material-grid figure";
  const active = new Map<HTMLElement, { image: HTMLImageElement; tween: gsap.core.Tween }>();
  function move(event: PointerEvent | FocusEvent, entering: boolean) {
    if (event instanceof PointerEvent && event.pointerType !== "mouse") return;
    const card = event.target instanceof Element && event.target.closest<HTMLElement>(selectors);
    if (!card || (event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) return;
    const image = card.querySelector<HTMLImageElement>("img");
    if (!image) return;
    active.get(card)?.tween.kill();
    const catalogue = card.classList.contains("catalog-card");
    const material = card.closest(".material-grid");
    const tween = gsap.to(image, {
      scale: entering ? material ? 1.075 : catalogue ? 1.047 : 1.055 : 1,
      xPercent: entering && material ? 1.7 : entering && !catalogue ? -1.3 : 0,
      transformOrigin: material ? "38% 56%" : catalogue ? "50% 64%" : "52% 50%",
      duration: entering ? .42 : .5, ease: "power2.out", overwrite: "auto",
      onComplete: () => { if (!entering) { active.delete(card); gsap.set(image, { clearProps: "transform,transformOrigin" }); } },
    });
    active.set(card, { image, tween });
  }
  const over = (e: PointerEvent) => move(e, true);
  const out = (e: PointerEvent) => move(e, false);
  const focused = (e: FocusEvent) => move(e, true);
  const unfocused = (e: FocusEvent) => move(e, false);
  scope.addEventListener("pointerover", over);
  scope.addEventListener("pointerout", out);
  scope.addEventListener("focusin", focused);
  scope.addEventListener("focusout", unfocused);
  return () => {
    scope.removeEventListener("pointerover", over);
    scope.removeEventListener("pointerout", out);
    scope.removeEventListener("focusin", focused);
    scope.removeEventListener("focusout", unfocused);
    for (const { image, tween } of active.values()) { tween.kill(); gsap.set(image, { clearProps: "transform,transformOrigin" }); }
  };
}

export function MotionDirector() {
  useEffect(() => {
    const root = document.documentElement;
    const main = document.querySelector<HTMLElement>("main");
    const header = document.querySelector<HTMLElement>(".masthead");
    const hero = main?.querySelector<HTMLElement>("#hero");
    const sequence = main?.querySelector<HTMLElement>(".chapter-sequence");
    if (!main || !hero || !header || !sequence) return;
    gsap.registerPlugin(ScrollTrigger);
    // Chapter layout owns resize order, not a second delayed plugin timer.
    ScrollTrigger.config({ autoRefreshEvents: "visibilitychange,DOMContentLoaded,load" });
    function updateHeader() {
      const dark = scrollY > 3 || (scrollY > 0 && header!.dataset.tone === "dark");
      const tone = dark ? "dark" : "cream-top";
      if (header!.dataset.tone !== tone) header!.dataset.tone = tone;
    }
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    window.addEventListener("pageshow", updateHeader);
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let leavePin: (() => void) | undefined;
    function preserveReading() { if (preference.matches) leavePin?.(); }
    preference.addEventListener("change", preserveReading);
    const mm = gsap.matchMedia(main);
    let playedEntrance = false;
    mm.add({
      normal: "(prefers-reduced-motion: no-preference)",
      reduced: "(prefers-reduced-motion: reduce)",
      fine: "(any-pointer: fine) and (any-hover: hover)",
      primary: "(pointer: fine) and (hover: hover)",
    }, context => {
      const { normal, fine, primary } = context.conditions!;
      root.dataset.motionProfile = normal ? (primary ? "desktop" : "mobile") : "reduced";
      if (!normal) { playedEntrance = true; root.dataset.heroEnter = "done"; return; }
      const chapters = chapterSequence(sequence, header);
      let mouse = primary;
      let keyboard = false;
      let frame = 0;
      let viewport = "";
      let depth: (() => void) | undefined;
      let hover: (() => void) | undefined;
      let pinEnabled = false;
      let hoverEnabled = false;
      leavePin = () => chapters?.fit(false);
      const enabled = () => mouse && fine && !keyboard && innerWidth >= 1000;
      function fit() {
        frame = 0;
        const rich = enabled();
        root.dataset.motionProfile = mouse && fine && !keyboard ? "desktop" : "mobile";
        if (rich !== pinEnabled) { pinEnabled = rich; depth?.(); depth = rich ? chairDepth(hero!) : undefined; }
        const art = mouse && fine && !keyboard;
        if (art !== hoverEnabled) { hoverEnabled = art; hover?.(); hover = art ? hoverArt(main!) : undefined; }
        const currentViewport = `${innerWidth}:${innerHeight}`;
        if (viewport && currentViewport !== viewport) ScrollTrigger.refresh();
        viewport = currentViewport;
        chapters?.fit(rich);
      }
      function schedule() { if (!frame) frame = requestAnimationFrame(fit); }
      function input(e: PointerEvent) {
        const detected = e.pointerType === "mouse";
        if (e.pointerType === "pen" || (!keyboard && detected === mouse)) return;
        if (keyboard && e.type !== "pointerdown") return;
        keyboard = false; mouse = detected; schedule();
      }
      function onReadingKey(event: KeyboardEvent) {
        if (keyboard || !["Tab", "PageDown", "PageUp", "Home", "End", "ArrowDown", "ArrowUp", " "].includes(event.key)) return;
        if (event.key !== "Tab" && event.target instanceof Element && event.target.closest("input,textarea,select,button,summary,[contenteditable],[role=button]")) return;
        keyboard = true;
        if (frame) cancelAnimationFrame(frame);
        fit();
      }
      const observer = new ResizeObserver(schedule);
      observer.observe(header);
      for (const panel of chapters?.panels ?? []) observer.observe(panel);
      window.addEventListener("resize", schedule, { passive: true });
      window.addEventListener("pointermove", input, { passive: true });
      window.addEventListener("pointerdown", input, { passive: true });
      window.addEventListener("keydown", onReadingKey, true);
      document.addEventListener(startupEvent, schedule);
      let observing = true;
      document.fonts.ready.then(() => { if (main.isConnected && observing) schedule(); });
      const disposeExpanders = expanders(main);
      const intro = gsap.timeline({ paused: true, onComplete: () => { root.dataset.heroEnter = "done"; } });
      const props = main.querySelectorAll<HTMLElement>(".hero-letter,.hero-product,.swatch-photo");
      function heroIntro() {
        if (playedEntrance || root.dataset.startup === "loading") return;
        playedEntrance = true; root.dataset.heroEnter = "done";
        if (location.hash && !["#hero", "#top"].includes(location.hash) || scrollY > 60 || document.hidden) return;
        intro.fromTo(".hero-letter", { clipPath: "inset(0 58% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .46, clearProps: "clipPath", ease: "power2.out" }, 0)
          .fromTo(".hero-product", { y: 17, opacity: .53 }, { y: 0, opacity: 1, duration: .63, clearProps: "transform,opacity", ease: "power2.out" }, .04)
          .fromTo(".swatch-photo", { clipPath: "inset(0 0 35% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: .43, clearProps: "clipPath", ease: "power2.out" }, .18).play();
      }
      document.addEventListener(startupEvent, heroIntro);
      heroIntro(); fit();
      gsap.fromTo(".work .hatching", { "--tension": .39 }, { "--tension": 1, ease: "none", scrollTrigger: { trigger: ".work-heading", start: "top 84%", end: "top 52%", scrub: true } });
      main.querySelectorAll<HTMLElement>(".project-pair figure:last-child > div").forEach(frame => {
        gsap.fromTo(frame, { "--flow-stitch": 0 }, { "--flow-stitch": 1, ease: "none", scrollTrigger: { trigger: frame, start: "top 86%", end: "top 56%", scrub: true } });
      });
      main.querySelectorAll<HTMLElement>(".services .card-photo").forEach((photo, i) => {
        gsap.fromTo(photo, { "--case-open": i === 1 ? "4%" : "-4%" }, { "--case-open": "0%", ease: "sine.out", scrollTrigger: { trigger: photo, start: "top 89%", end: "top 58%", scrub: true } });
      });
      const restaurant = gsap.timeline({ scrollTrigger: { trigger: ".business-photo", start: "top 84%", end: "bottom 38%", scrub: true } });
      restaurant.fromTo(".business-unit.rear", { x: 11, y: 5 }, { x: -7, y: 0, duration: .75, ease: "sine.out" }, 0)
        .fromTo(".business-unit.middle", { x: -8, y: -3 }, { x: 0, y: 0, duration: .84, ease: "sine.inOut" }, 0)
        .fromTo(".business-unit.front", { x: -21, y: 10 }, { x: 12, y: -2, duration: 1, ease: "sine.inOut" }, 0);
      main.querySelectorAll<HTMLElement>("#materials > .wrap > .material-grid .material-photo").forEach((photo, i) => gsap.fromTo(photo, { "--tuck": i === 1 ? .57 : .32 }, { "--tuck": 0, ease: "sine.out", scrollTrigger: { trigger: photo, start: "top 90%", end: "top 57%", scrub: true } }));
      main.querySelectorAll<HTMLElement>(".steps li, .benefit-list, #prices .price-row").forEach(row => gsap.fromTo(row, { "--rule-draw": 0 }, {
        "--rule-draw": 1, ease: "none", scrollTrigger: { trigger: row, start: "top 88%", end: "top 65%", scrub: true },
      }));
      return () => {
        observing = false; cancelAnimationFrame(frame); observer.disconnect();
        window.removeEventListener("resize", schedule);
        window.removeEventListener("pointermove", input);
        window.removeEventListener("pointerdown", input);
        window.removeEventListener("keydown", onReadingKey, true);
        document.removeEventListener(startupEvent, schedule);
        document.removeEventListener(startupEvent, heroIntro);
        disposeExpanders(); leavePin = undefined;
        chapters?.disconnect(main.isConnected); depth?.(); hover?.(); intro.kill();
        gsap.set(props, { clearProps: "clipPath,transform,opacity" });
      };
    });
    return () => {
      preference.removeEventListener("change", preserveReading);
      mm.revert(); delete root.dataset.motionProfile; delete root.dataset.heroEnter;
      window.removeEventListener("scroll", updateHeader);
      window.removeEventListener("pageshow", updateHeader);
    };
  }, []);
  return null;
}
