"use client";

import gsap from "gsap";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { startupEvent } from "./startup";

const samples = ["olive", "terracotta"];
const names = ["Букле", "Оливковая шенилловая ткань", "Терракотовый велюр"];
const nextSample = "Переключить образец обивки";

export function UpholsteryMotion({ chairSizes, swatchSizes }: { chairSizes: string; swatchSizes: string }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [targets, setTargets] = useState<{ chair: HTMLElement; swatch: HTMLElement }>();
  useEffect(() => {
    const hero = anchor.current?.closest(".hero-set");
    const chair = hero?.querySelector<HTMLElement>(".hero-chair");
    const swatch = hero?.querySelector<HTMLElement>(".swatch-photo");
    if (!hero || !chair || !swatch) return;
    function attach() {
      if (document.hidden || document.documentElement.dataset.startup === "loading") return;
      if (chair!.dataset.resourceFallback || swatch!.dataset.resourceFallback) return;
      setTargets({ chair: chair!, swatch: swatch! });
      observer.disconnect();
      document.removeEventListener(startupEvent, attachIfVisible);
      document.removeEventListener("visibilitychange", attachIfVisible);
    }
    let visible = false;
    function attachIfVisible() { if (visible) attach(); }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.intersectionRatio >= .22; attachIfVisible(); }, { threshold: .22 });
    observer.observe(hero);
    document.addEventListener(startupEvent, attachIfVisible);
    document.addEventListener("visibilitychange", attachIfVisible);
    return () => { observer.disconnect(); document.removeEventListener(startupEvent, attachIfVisible); document.removeEventListener("visibilitychange", attachIfVisible); };
  }, []);
  useEffect(() => {
    const hero = targets?.chair.closest<HTMLElement>(".hero-set");
    if (!hero || !targets) return;
    const { chair, swatch } = targets;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const all = [...hero.querySelectorAll<HTMLElement>("[data-upholstery]")];
    const pairs = samples.map(sample => all.filter(layer => layer.dataset.upholstery === sample));
    let active = true;
    let visible = false;
    let decoded = false;
    let introduced = false;
    let sampleIndex = 0;
    let sequence: gsap.core.Timeline | undefined;
    let change: gsap.core.Timeline | undefined;
    let deadline: number | undefined;
    function mark(index: number) {
      sampleIndex = index; hero!.dataset.upholsterySample = String(index);
      swatch.setAttribute("aria-label", `${nextSample}. Сейчас: ${names[index]}`);
    }
    function endPreview(settle: boolean) {
      sequence?.kill(); sequence = undefined; window.clearTimeout(deadline);
      if (settle) { change?.kill(); gsap.set(all, { opacity: 0, zIndex: 0 }); mark(0); }
    }
    function wear(next: number, immediate = false) {
      const outgoing = pairs[sampleIndex - 1] ?? [];
      const incoming = pairs[next - 1] ?? [];
      const others = all.filter(layer => !outgoing.includes(layer) && !incoming.includes(layer));
      change?.kill(); mark(next);
      if (immediate) {
        gsap.set(all, { opacity: 0, zIndex: 0 });
        if (incoming.length) gsap.set(incoming, { opacity: 1, zIndex: 1 });
        return;
      }
      // Do not leak a third (cream) sample through between olive and velvet.
      change = gsap.timeline();
      if (incoming.length) {
        change.set(incoming, { zIndex: 2 }, 0);
        if (outgoing.length) change.set(outgoing, { zIndex: 1 }, 0);
        if (others.length) change.to(others, { opacity: 0, duration: .31, ease: "sine.inOut" }, 0);
        change.to(incoming, { opacity: 1, duration: .48, ease: "sine.inOut" }, .02);
        if (outgoing.length) change.set(outgoing, { opacity: 0, zIndex: 0 }, .50);
      } else change.to(all, { opacity: 0, duration: .48, ease: "sine.inOut" });
    }
    function advance() {
      if (!decoded) return;
      introduced = true; endPreview(false);
      wear((sampleIndex + 1) % names.length, reduced.matches);
    }
    function keyboard(event: KeyboardEvent) {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault(); if (!event.repeat) advance();
    }
    function focus() {
      if (!sequence) return;
      introduced = true; endPreview(false); wear(sampleIndex, true);
    }
    function autoplay() {
      if (introduced || !decoded || !visible || document.hidden || swatch.matches(":focus") || reduced.matches) return;
      introduced = true;
      // Finite product presentation with a wall-clock cap on busy devices.
      sequence = gsap.timeline({ onComplete: () => endPreview(false) });
      sequence.addLabel("boucle", 0).call(() => wear(1), [], 1.12)
        .addLabel("chenille", 1.65).call(() => wear(2), [], 2.45)
        .addLabel("velvet", 2.98).call(() => wear(0), [], 3.78)
        .addLabel("rest", 4.31).call(() => {}, [], "rest");
      deadline = window.setTimeout(() => endPreview(true), 4530);
    }
    function visibility() { if (sequence && (!visible || document.hidden)) endPreview(true); autoplay(); }
    function preference() { if (sequence) endPreview(true); else if (decoded) wear(sampleIndex, true); autoplay(); }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.intersectionRatio >= .22; visibility(); }, { threshold: .22 });
    observer.observe(hero);
    swatch.addEventListener("click", advance); swatch.addEventListener("keydown", keyboard); swatch.addEventListener("focus", focus);
    reduced.addEventListener("change", preference); document.addEventListener("visibilitychange", visibility);
    hero.dataset.upholsteryState = "loading";
    const images = [...chair.querySelectorAll("img"), ...swatch.querySelectorAll("img")];
    void Promise.all(images.map(image => image.decode())).then(() => {
      if (!active) return;
      decoded = true; hero.dataset.upholsteryState = "decoded_or_ready";
      swatch.setAttribute("role", "button"); swatch.tabIndex = 0; swatch.dataset.interactive = "true";
      mark(0); autoplay();
    }, () => { if (active) hero.dataset.upholsteryState = "fallback_ready"; });
    return () => {
      active = false; endPreview(false); change?.kill(); observer.disconnect();
      document.removeEventListener("visibilitychange", visibility); reduced.removeEventListener("change", preference);
      swatch.removeEventListener("click", advance); swatch.removeEventListener("keydown", keyboard); swatch.removeEventListener("focus", focus);
      swatch.removeAttribute("role"); swatch.removeAttribute("tabindex"); swatch.removeAttribute("aria-label");
      delete swatch.dataset.interactive; delete hero.dataset.upholsteryState; delete hero.dataset.upholsterySample;
      gsap.set(all, { clearProps: "opacity,zIndex" });
    };
  }, [targets]);
  return <>
    <span ref={anchor} hidden aria-hidden="true" />
    {targets && ([targets.chair, targets.swatch] as const).map((target, index) =>
      createPortal(samples.map(fabric => (
        <div key={fabric} className="upholstery-layer" data-upholstery={fabric} aria-hidden="true">
          <Image src={`/media/${index === 0 ? `hero-${fabric}` : `${fabric}-macro`}.webp`}
            alt="" fill sizes={index === 0 ? chairSizes : swatchSizes} loading="eager" fetchPriority="low" />
        </div>
      )), target, index === 0 ? "chair" : "swatch"),
    )}
  </>;
}
