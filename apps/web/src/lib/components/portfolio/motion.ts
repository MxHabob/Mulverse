import { prefersReducedMotion } from "@mulverse/ui";
import { gsap } from "#lib/motion/gsap.js";

type RevealOptions = {
  footer?: boolean;
  start?: string;
};

export function reveal(node: HTMLElement, options: RevealOptions = {}) {
  if (prefersReducedMotion()) {
    return {
      destroy() {},
    };
  }
  const children = Array.from(node.children);
  const targets = options.footer
    ? children
    : children.length
      ? children
      : [node];
  const context = gsap.context(() => {
    gsap.fromTo(
      targets,
      {
        yPercent: options.footer ? 100 : 22,
        autoAlpha: 0,
        skewY: options.footer ? 1 : 0,
      },
      {
        yPercent: 0,
        autoAlpha: 1,
        skewY: 0,
        duration: 0.7,
        ease: "power3.out",
        stagger: options.footer ? 0.1 : 0.06,
        scrollTrigger: {
          trigger: node,
          scroller: document.getElementById("main-content") ?? undefined,
          start: options.start ?? "top 88%",
          toggleActions: "play none none reverse",
          invalidateOnRefresh: true,
        },
      },
    );
  }, node);

  return {
    destroy() {
      context.revert();
    },
  };
}

export function revealWords(
  node: HTMLElement,
  options: { once?: boolean } = {},
) {
  if (prefersReducedMotion()) {
    return {
      destroy() {},
    };
  }
  const words = node.querySelectorAll<HTMLElement>("[data-word]");
  const context = gsap.context(() => {
    gsap.fromTo(
      words,
      { yPercent: 110, rotateX: -45, autoAlpha: 0 },
      {
        yPercent: 0,
        rotateX: 0,
        autoAlpha: 1,
        duration: 0.8,
        ease: "power4.out",
        stagger: 0.055,
        scrollTrigger: {
          trigger: node,
          scroller: document.getElementById("main-content") ?? undefined,
          start: "top 86%",
          toggleActions: options.once
            ? "play none none none"
            : "play none none reverse",
        },
      },
    );
  }, node);

  return {
    destroy() {
      context.revert();
    },
  };
}

export function fluidButton(node: HTMLElement) {
  const circle = node.querySelector<HTMLElement>(".ball");
  if (!circle) return;

  let relX = 0;
  let relY = 0;
  const ease = "cubic-bezier(.4,0,.1,1)";
  const onEnter = (event: MouseEvent): void => {
    const bounds = node.getBoundingClientRect();
    const isTop = event.clientY < bounds.top + bounds.height / 2;
    relX = ((event.pageX - bounds.left) / bounds.width) * 100;
    relY = isTop ? 0 : 100;

    gsap.set(circle, { top: `${relY}%`, left: `${relX}%` });
    gsap.to(circle, { duration: 0.6, ease });
  };
  const onLeave = (): void => {
    gsap.to(circle, {
      duration: 0.6,
      top: `${relY}%`,
      left: `${relX}%`,
      ease,
    });
  };

  node.addEventListener("mouseenter", onEnter);
  node.addEventListener("mouseleave", onLeave);

  return {
    destroy() {
      node.removeEventListener("mouseenter", onEnter);
      node.removeEventListener("mouseleave", onLeave);
      gsap.killTweensOf(circle);
    },
  };
}
