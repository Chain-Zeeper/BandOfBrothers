"use client";

import { useEffect } from "react";

export default function RevealObserver() {
  useEffect(() => {
    const observed = new WeakSet<Element>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });

    const observeReveals = (root: ParentNode) => {
      root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((item) => {
        if (!observed.has(item)) {
          observed.add(item);
          observer.observe(item);
        }
      });
    };

    observeReveals(document);
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement) {
          if (node.matches("[data-reveal]")) observeReveals(node.parentElement ?? document);
          else observeReveals(node);
        }
      }));
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, []);

  return null;
}
