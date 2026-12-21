import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const clamp = gsap.utils.clamp;
const closed = "inset(100% 0% 0% 0%)";
const open = "inset(0% 0% 0% 0%)";
const query = <T extends HTMLElement = HTMLElement>(all: ParentNode, selector: string) => Array.from(all.querySelectorAll<T>(selector));
const viewport = () => `${innerWidth}:${document.documentElement.clientHeight}`;

export function chapterSequence(sequence: HTMLElement, header: HTMLElement) {
  const stage = sequence.querySelector<HTMLElement>(".chapter-stage");
  const sections = query(stage ?? sequence, ":scope > [data-pin]");
  const panels = sections.flatMap(section => query(section, ".pin-panel"));
  if (!stage || sections.length !== 3 || panels.length !== 3) return;
  const [work, services, prices] = sections;
  const hatching = work.querySelector<HTMLElement>(".hatching");
  const photos = query(work, ".project-pair figure > div");
  const sleeves = query(services, ".card-photo");
  const seams = query(prices, ".price-row");
  const titles = sections.map(section => section.querySelector<HTMLElement>("h2"));
  let anchors: number[] = [];
  let trigger: ScrollTrigger | undefined;
  let chapter: gsap.Context | undefined;
  let park = -1;
  let lastHash = "";
  let geometryKey = "";
  let sizedViewport = "";
  let readingStage = false;
  let retained = -1;
  let restoreFrame = 0;
  const entryAddress = location.href;
  const initialPhase = indexAt();
  let entryPending = initialPhase >= 0;

  function indexAt(hash = location.hash) { return sections.findIndex(section => `#${section.id}` === hash); }
  function jump(index: number, behavior: ScrollBehavior) {
    if (!trigger || !anchors.length) return;
    window.scrollTo({ top: trigger.start + anchors[index], behavior });
    if (behavior === "instant") ScrollTrigger.update();
  }
  function settledAnchor(index: number) {
    cancelAnimationFrame(restoreFrame);
    restoreFrame = requestAnimationFrame(() => {
      restoreFrame = requestAnimationFrame(() => {
        if (trigger && sizedViewport === viewport()) jump(index, "instant");
        restoreFrame = 0;
      });
    });
  }
  function settleEntry() {
    if (entryPending && location.href === entryAddress && trigger) {
      settledAnchor(initialPhase);
      entryPending = false;
    }
  }
  function userNavigated() {
    retained = -1;
    entryPending = false;
    cancelAnimationFrame(restoreFrame);
    restoreFrame = 0;
  }
  function update(progress: number, spans: number[]) {
    // A native resize can reposition the document before layout settles.
    // That intermediate offset is not a new reading selection.
    if (sizedViewport !== viewport()) return;
    readingStage = progress > 0 && progress < 1;
    const cursor = progress * spans.reduce((sum, span) => sum + span, 0);
    const index = cursor >= spans[0] + spans[1] + spans[2] + spans[3] * .86 ? 2 : cursor >= spans[0] + spans[1] * .86 ? 1 : 0;
    if (park === index) return;
    park = index;
    sequence.dataset.chapter = sections[index].id;
    sections.forEach((section, i) => { section.inert = i !== index; });
  }
  function clear(keepPosition = true) {
    const active = trigger && (sizedViewport === viewport() ? trigger.isActive : readingStage) ? sections[park] : undefined;
    if (keepPosition && active) retained = park;
    const successor = sequence.nextElementSibling;
    const nextTop = trigger && scrollY > trigger.end ? successor?.getBoundingClientRect().top : undefined;
    chapter?.revert();
    trigger = undefined;
    chapter = undefined;
    park = -1;
    sizedViewport = "";
    readingStage = false;
    delete sequence.dataset.pinned;
    delete sequence.dataset.chapter;
    for (const property of ["--stage-height", "--stage-top", "--stage-travel"]) sequence.style.removeProperty(property);
    for (const section of sections) { section.inert = false; delete section.dataset.pinActive; }
    if (!keepPosition) return;
    ScrollTrigger.refresh();
    if (active) window.scrollBy({top: active.getBoundingClientRect().top - header.offsetHeight, behavior: "instant"});
    else if (nextTop !== undefined && successor) window.scrollBy({top: successor.getBoundingClientRect().top - nextTop, behavior: "instant"});
  }
  function fit(enabled: boolean) {
    if (!enabled) { if (trigger) clear(); geometryKey = ""; return; }
    const mast = header.offsetHeight;
    const available = document.documentElement.clientHeight - mast;
    if (available < 585) { if (trigger) clear(); geometryKey = ""; return; }
    const naturalBefore = !trigger ? sections.map(section => section.getBoundingClientRect()) : null;
    const successor = sequence.nextElementSibling;
    const nextTop = successor?.getBoundingClientRect().top;
    const before = !trigger ? sequence.getBoundingClientRect().top : undefined;
    const place = () => {
      sequence.dataset.pinned = "";
      sequence.style.setProperty("--stage-height", `${available}px`);
      sections.forEach(section => { section.dataset.pinActive = ""; });
    };
    place();
    const heights = panels.map(panel => panel.offsetHeight);
    // If any chapter cannot expose intact copy, photos and controls, use the
    // same page in its original vertical reading order.
    if (heights.some(height => height + 18 > available)) { clear(); geometryKey = ""; return; }
    const key = `${mast}:${available}:${sequence.offsetWidth}:${heights.join(":")}`;
    if (key === geometryKey && trigger) return;
    const originalProgress = trigger?.isActive ? trigger.progress : undefined;
    const wasBelow = !!trigger && scrollY > trigger.end;
    if (trigger) { clear(false); place(); }
    geometryKey = key;
    sizedViewport = viewport();
    const spans = [Math.round(clamp(295, 535, heights[0] * .69)), Math.round(clamp(185, 295, available * .31)),
      Math.round(clamp(325, 595, heights[1] * .77)), Math.round(clamp(190, 300, available * .32)), Math.round(clamp(340, 575, heights[2] * .82))];
    const [look, first, browse, second, read] = spans;
    // Let the incoming photos and paper cover the album first. Keep its title
    // intact until the rising edge has passed both actual title boxes, rather
    // than juxtaposing a half-cut caption with an incoming title.
    const stageTop = stage!.getBoundingClientRect().top;
    const titleGate = (outgoing?: HTMLElement | null, incoming?: HTMLElement | null) => {
      if (!outgoing || !incoming) return .91;
      const line = Math.min(outgoing.getBoundingClientRect().top, incoming.getBoundingClientRect().top);
      const edge = clamp(0, 1, (line - stageTop - 8) / available);
      // The paper edge follows sine.inOut; invert it to find the crossing.
      return Math.acos(2 * edge - 1) / Math.PI;
    };
    const catalogueTitleAt = titleGate(titles[0], titles[1]);
    const rateTitleAt = titleGate(titles[1], titles[2]);
    const priceStart = look + first + browse;
    const distance = priceStart + second + read;
    anchors = [Math.round(look * .71), Math.round(look + first + browse * .62), Math.round(priceStart + second + read * .63)];
    sequence.style.setProperty("--stage-top", `${mast}px`);
    sequence.style.setProperty("--stage-travel", `${distance}px`);
    chapter = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      tl.addLabel("comparison", 0).addLabel("catalogue-caseover", look).addLabel("catalogue-read", look + first)
        .addLabel("rate-sheet", priceStart).addLabel("rate-read", priceStart + second).addLabel("release", distance);
      if (hatching) tl.fromTo(hatching, { clipPath: "inset(0% 68% 0% 0%)" }, { clipPath: open, duration: look * .43 }, look * .05);
      if (photos.length) {
        tl.fromTo(photos.at(-1)!, { "--stitch": 0 }, { "--stitch": 1, duration: look * .47 }, look * .17);
        tl.to(photos.at(-1)!, { "--stitch": 0, duration: first * .57 }, look + first * .06);
      }
      tl.fromTo(services, { clipPath: closed }, { clipPath: open, duration: first, ease: "sine.inOut" }, look);
      function settleTitle(title: HTMLElement | null, start: number, span: number, fraction: number) {
        if (!title) return;
        tl.fromTo(title, { opacity: 0 }, { opacity: 1, duration: Math.min(.09, 1 - fraction) * span, ease: "sine.out" }, start + fraction * span);
      }
      settleTitle(titles[1], look, first, catalogueTitleAt);
      if (sleeves.length) tl.fromTo(sleeves, { "--case-edge": 1 }, { "--case-edge": 0, duration: first * .42, stagger: { amount: first * .19 }, ease: "power1.out" }, look + first * .32);
      tl.fromTo(prices, { clipPath: closed }, { clipPath: open, duration: second, ease: "sine.inOut" }, priceStart);
      settleTitle(titles[2], priceStart, second, rateTitleAt);
      tl.fromTo(stage, { "--stage-light": "0%" }, { "--stage-light": "100%", duration: second, ease: "sine.inOut" }, priceStart);
      if (seams.length) tl.fromTo(seams, { "--stitch": 0 }, { "--stitch": 1, duration: read * .48, stagger: { amount: read * .21 } }, priceStart + second * .75);
      tl.to({}, { duration: .001 }, distance - .001);
      // Native sticky owns stage geometry; ScrollTrigger owns only the
      // reversible visual clock, avoiding a fixed-position layout swap.
      trigger = ScrollTrigger.create({ id: "forma-chapters", trigger: sequence, start: `top ${mast}px`, end: `+=${distance}`,
        animation: tl, scrub: true, onUpdate: self => update(self.progress, spans), onRefresh: self => update(self.progress, spans), });
      update(trigger.progress, spans);
    }, sequence);
    ScrollTrigger.refresh();
    if (originalProgress !== undefined && trigger) window.scrollTo({ top: trigger.start + (trigger.end - trigger.start) * originalProgress, behavior: "instant" });
    else if (retained >= 0) {
      const target = retained; retained = -1;
      jump(target, "instant"); settledAnchor(target);
    } else if (nextTop !== undefined && successor && (wasBelow || nextTop < mast)) window.scrollBy({top: successor.getBoundingClientRect().top - nextTop, behavior: "instant"});
    else if (indexAt() >= 0 && !lastHash) {
      jump(indexAt(), "instant"); lastHash = location.href;
      if (document.readyState === "complete") settleEntry();
    } else if (before !== undefined && before < mast - 50) {
      const visible = naturalBefore?.findIndex(rect => rect.top < mast + available / 2 && rect.bottom > mast) ?? -1;
      if (visible >= 0) jump(visible, "instant");
    }
    ScrollTrigger.update();
  }
  function guardCoveredControl(event: MouseEvent) {
    if (!trigger?.isActive || park < 0 || (event.type === "click" && event.detail === 0) || !(event.target instanceof Element)) return;
    const owner = event.target.closest("a,button,input,select,textarea,summary")?.closest<HTMLElement>("[data-pin]");
    if (!owner) return;
    // The incoming leaf stays semantically inert until readable, but its
    // painted surface must block an accidental click on a prior CTA below it.
    const covered = owner !== sections[park] || sections.slice(park + 1).some(leaf => {
      const cut = getComputedStyle(leaf).clipPath.match(/^inset\(([\d.]+)%/);
      if (!cut) return false;
      const bounds = leaf.getBoundingClientRect();
      return event.clientY >= bounds.top + bounds.height * Number(cut[1]) / 100 && event.clientY < bounds.bottom;
    });
    if (covered) { event.preventDefault(); event.stopPropagation(); }
  }
  function onClick(event: MouseEvent) {
    if (!trigger || event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[href]");
    if (!link || link.target) return;
    const url = new URL(link.href);
    const index = indexAt(url.hash);
    if (index < 0 || url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
    event.preventDefault(); userNavigated();
    if (location.hash !== url.hash) history.pushState(history.state, "", url.hash);
    lastHash = location.href;
    jump(index, "smooth");
  }
  function onLocation() {
    if (location.href === lastHash) return;
    userNavigated(); lastHash = location.href;
    const index = indexAt(); if (index >= 0) jump(index, "instant");
  }
  sequence.addEventListener("pointerdown", guardCoveredControl, true);
  sequence.addEventListener("click", guardCoveredControl, true);
  document.addEventListener("click", onClick);
  window.addEventListener("hashchange", onLocation);
  window.addEventListener("popstate", onLocation);
  window.addEventListener("load", settleEntry, { once: true });
  window.addEventListener("wheel", userNavigated, { passive: true });
  window.addEventListener("touchmove", userNavigated, { passive: true });
  return { fit, panels, disconnect(keepPosition = false) {
    clear(keepPosition); userNavigated();
    sequence.removeEventListener("pointerdown", guardCoveredControl, true);
    sequence.removeEventListener("click", guardCoveredControl, true);
    document.removeEventListener("click", onClick);
    window.removeEventListener("hashchange", onLocation);
    window.removeEventListener("popstate", onLocation);
    window.removeEventListener("load", settleEntry);
    window.removeEventListener("wheel", userNavigated);
    window.removeEventListener("touchmove", userNavigated);
  } };
}

export function chairDepth(hero: HTMLElement) {
  const footprint = hero.querySelector<HTMLElement>(".hero-product");
  const retreat = hero.querySelector<HTMLElement>(".hero-retreat");
  const macro = hero.querySelector<HTMLElement>(".swatch");
  if (!footprint || !retreat || !macro) return;
  const pullChair = gsap.quickTo(retreat, "x", { duration: .62, ease: "power3.out" });
  const pullMacro = gsap.quickTo(macro, "x", { duration: .54, ease: "power2.out" });
  function reset() { pullChair(0); pullMacro(0); }
  function move(event: PointerEvent) {
    if (event.pointerType !== "mouse" || document.hidden || document.documentElement.dataset.startup === "loading" || (event.target instanceof Element && event.target.closest(".swatch, a, button"))) { reset(); return; }
    const r = footprint!.getBoundingClientRect();
    const horizontal = clamp(-1, 1, (event.clientX - r.left - r.width * .5) / Math.max(1, r.width * .7));
    const vertical = Math.max(r.top - event.clientY, event.clientY - r.bottom, 0);
    const gain = Math.sin(horizontal * Math.PI) * (1 - clamp(0, 1, vertical / 145));
    pullChair(-24 * gain); pullMacro(7 * gain);
  }
  hero.addEventListener("pointermove", move, { passive: true });
  hero.addEventListener("pointerleave", reset);
  document.addEventListener("visibilitychange", reset);
  return () => {
    hero.removeEventListener("pointermove", move);
    hero.removeEventListener("pointerleave", reset);
    document.removeEventListener("visibilitychange", reset);
    pullChair.tween.kill(); pullMacro.tween.kill();
    gsap.set([retreat, macro], { clearProps: "transform" });
  };
}
