"use client";

import { useEffect } from "react";

// Blocks that rise into view without needing any markup of their own.
const risers = [
  ".reveal-image", ".story-item", ".latest-stories__grid article",
  ".about-intro-grid>*", ".leader-card", ".chapter-map", ".chapter-card", ".about-cta",
  ".charity-intro>*", ".charity-story", ".charity-gallery figure", ".charity-cta>*",
  ".gallery-card", ".stories-card",
  ".brm-card", ".brm-two-col article", ".brm-guidance article", ".brm-faq details",
  ".join-page__copy>*", ".join-request-form",
].join(",");

export default function RevealObserver() {
  useEffect(() => {
    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver((entries) => {
      let order = 0;
      entries.forEach(({ target, isIntersecting, boundingClientRect }) => {
        const element = target as HTMLElement;
        const isRiser = element.matches(risers);
        if (isIntersecting) {
          element.classList.add("is-visible");
          if (isRiser) {
            element.style.setProperty("--rise-delay", `${Math.min(order++, 5) * 90}ms`);
            element.dataset.rise = "in";
          }
          observer.unobserve(element);
        } else if (isRiser && boundingClientRect.top > 0) {
          element.dataset.rise = "wait";
        }
      });
    }, { threshold: 0.05, rootMargin: "0px 0px -35px 0px" });

    const observe = (root: Element) => {
      const selector = `[data-reveal],${risers}`;
      [...(root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)].forEach((item) => {
        if (seen.has(item)) return;
        seen.add(item);
        observer.observe(item);
      });
    };
    // Clear the finished animation so hover and highlight effects can take over.
    const finish = (event: AnimationEvent) => {
      if (event.animationName === "rise" && event.target instanceof HTMLElement) delete event.target.dataset.rise;
    };

    observe(document.body);
    document.addEventListener("animationend", finish);
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node instanceof Element) observe(node);
      }));
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer.disconnect();
      document.removeEventListener("animationend", finish);
    };
  }, []);

  return null;
}
