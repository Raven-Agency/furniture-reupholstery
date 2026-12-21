"use client";

import { useEffect, useRef, useState } from "react";
import { BrandText } from "./brand-text";

export const startupEvent = "forma:startup";

type ResourceState = "loading" | "decoded_or_ready" | "failed" | "fallback_ready";

async function beforeTimeout<T>(task: Promise<T>, delay: number): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error("Resource idle")), delay);
      }),
    ]);
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
  }
}

async function decode(image: HTMLImageElement) {
  for (;;) {
    const source = image.currentSrc;
    try {
      await image.decode();
      if (image.naturalWidth) return image.currentSrc;
    } catch (error) {
      if (image.currentSrc !== source) continue;
      throw error;
    }
    throw new Error("Image has no pixels");
  }
}

export function Startup({ name, client, surface }: { name: string; client: boolean; surface?: string }) {
  const overlay = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    let active = true;

    function forceRevealFromCache(event: PageTransitionEvent) {
      if (!event.persisted || root.dataset.startup !== "loading") return;
      root.dataset.startup = "ready";
      root.dataset.startupRevealed = "true";
      overlay.current?.setAttribute("aria-hidden", "true");
      performance.mark("forma:hero-revealed");
      document.dispatchEvent(new Event(startupEvent));
    }

    window.addEventListener("pageshow", forceRevealFromCache);

    if (root.dataset.startup !== "loading") {
      root.dataset.startupRevealed = "true";
      return () => {
        window.removeEventListener("pageshow", forceRevealFromCache);
      };
    }

    let revision = 0;
    const pending = () => active && root.dataset.startup === "loading";
    const resources = [...document.querySelectorAll<HTMLElement>("[data-startup-image]")];
    // Only the visible first composition blocks readiness. Below-fold images
    // use native loading and their already reserved layout geometry.
    const totalUnits = resources.length + 1;
    let completedUnits = 0;
    const markStep = () => {
      if (!active) return;
      completedUnits = Math.min(totalUnits, completedUnits + 1);
      setProgress(completedUnits / totalUnits);
    };
    const decodedSources = new Map<HTMLImageElement, string>();

    async function confirm(image: HTMLImageElement, timeout: number) {
      decodedSources.set(image, await beforeTimeout(decode(image), timeout));
    }

    const controllers = resources.map(async resource => {
      const state = (value: ResourceState) => {
        if (pending()) resource.dataset.resourceState = value;
      };
      const image = resource.querySelector("img");
      state("loading");
      try {
        if (!image) throw new Error("Image element unavailable");
        await confirm(image, 4700);
        state("decoded_or_ready");
        markStep();
      } catch {
        if (!pending()) return;
        state("failed");
        const fallback = resource.dataset.startupImage;
        if (image && fallback) {
          resource.querySelector("source")?.removeAttribute("srcset");
          image.removeAttribute("srcset");
          image.src = fallback;
          try {
            await confirm(image, 1700);
            state("fallback_ready");
            markStep();
            return;
          } catch {
            // The component also has a lightweight CSS fallback.
          }
        }
        if (!pending()) return;
        resource.dataset.resourceFallback = "static";
        state("fallback_ready");
        markStep();
      }
    });

    const fonts = async () => {
      const families = getComputedStyle(root);
      const face = (property: string) => families.getPropertyValue(property).trim().split(",")[0];
      root.dataset.startupFonts = "loading";
      try {
        const results = await beforeTimeout(
          Promise.all([
            document.fonts.load(`650 16px ${face("--inter-cyrillic")}`, client && /[А-Яа-яЁё]/u.test(name) ? name : "Восстановим мебель"),
            document.fonts.load(`650 16px ${face("--inter-latin")}`, client && /[A-Za-z]/u.test(name) ? name : "A1"),
          ]),
          3200,
        );
        if (results.some(group => !group.length || group.some(font => font.status !== "loaded"))) {
          throw new Error("Font unavailable");
        }
        if (pending()) root.dataset.startupFonts = "decoded_or_ready";
      } catch {
        if (pending()) root.dataset.startupFonts = "fallback_ready";
      } finally {
        markStep();
      }
    };

    function resize() {
      revision++;
    }

    async function release() {
      await Promise.all([...controllers, fonts()]);
      while (pending()) {
        const version = revision;
        const images = resources
          .filter(resource => !resource.dataset.resourceFallback)
          .map(resource => resource.querySelector("img")!);
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        if (!pending()) return;
        const changed = images.filter(
          image => !image.complete || !image.naturalWidth || decodedSources.get(image) !== image.currentSrc,
        );
        if (version !== revision || changed.length) {
          await Promise.all(
            changed.map(async image => {
              try {
                await confirm(image, 1700);
              } catch {
                if (!pending()) return;
                const resource = image.closest<HTMLElement>("[data-startup-image]")!;
                resource.dataset.resourceFallback = "static";
                resource.dataset.resourceState = "fallback_ready";
              }
            }),
          );
          continue;
        }
        setProgress(1);
        const fallback =
          root.dataset.startupFonts === "fallback_ready" ||
          resources.some(resource => resource.dataset.resourceState === "fallback_ready");
        root.dataset.startup = fallback ? "fallback_ready" : "ready";
        root.dataset.startupRevealed = "true";
        overlay.current?.setAttribute("aria-hidden", "true");
        performance.mark("forma:hero-revealed");
        document.dispatchEvent(new Event(startupEvent));
      }
    }

    window.addEventListener("resize", resize);
    void release();
    return () => {
      active = false;
      window.removeEventListener("resize", resize);
      window.removeEventListener("pageshow", forceRevealFromCache);
    };
  }, [client, name]);

  return (
    <div ref={overlay} className="startup" style={surface ? { backgroundColor: surface } : undefined} data-client-loader={client ? "" : undefined} role="status" aria-live="polite">
      <span className="startup-brand" aria-hidden="true">
        <BrandText name={name.toLocaleUpperCase("ru")} />
      </span>
      <div className="startup-track" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>
      <span className="startup-label">Подготавливаем страницу</span>
    </div>
  );
}
