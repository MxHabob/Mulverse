import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";

type AboutScrollStoryMotionOptions = {
  experience: HTMLElement;
  heroTitle: HTMLElement;
  statementPanel: HTMLElement;
  inlineBrand: HTMLElement;
  detailPanel: HTMLElement;
  teamPanel: HTMLElement;
  scrollCue: HTMLElement;
  onProgress: (progress: number, teamActive: boolean) => void;
};

export function setupAboutScrollStoryMotion({
  experience,
  heroTitle,
  statementPanel,
  inlineBrand,
  detailPanel,
  teamPanel,
  scrollCue,
  onProgress,
}: AboutScrollStoryMotionOptions): () => void {
  const matchMedia = gsap.matchMedia();
  let refreshFrame = 0;

  matchMedia.add("all", () => {
    const inlineDirection = document.documentElement.dir === "rtl" ? -1 : 1;
    const mobileLayout = window.matchMedia("(max-width: 811px)").matches;
    const scroller = document.getElementById("main-content");
    const detailExitAt = 1.12;
    const teamRevealAt = 1.28;
    const teamHoldStartsAt = 1.52;
    const teamHoldDuration = 0.65;
    const timelineEnd = teamHoldStartsAt + teamHoldDuration;

    const context = gsap.context(() => {
      gsap.set(statementPanel, { xPercent: 0, autoAlpha: 0 });
      gsap.set(heroTitle, {
        x: 0,
        y: 0,
        scale: 1,
        transformOrigin: mobileLayout
          ? "center center"
          : inlineDirection === 1
            ? "left top"
            : "right top",
      });
      const getBrandTransform = () => {
        const panelX = gsap.getProperty(statementPanel, "xPercent");
        const panelOpacity = gsap.getProperty(statementPanel, "autoAlpha");
        gsap.set(statementPanel, { xPercent: 0, autoAlpha: 1 });
        const titleBounds = heroTitle.getBoundingClientRect();
        const brandBounds = inlineBrand.getBoundingClientRect();
        gsap.set(statementPanel, { xPercent: panelX, autoAlpha: panelOpacity });
        if (
          !titleBounds.width ||
          !titleBounds.height ||
          !brandBounds.width ||
          !brandBounds.height
        ) {
          throw new Error(
            "About scroll story brand targets have no measurable size.",
          );
        }

        const scale = brandBounds.width / titleBounds.width;
        return {
          x:
            inlineDirection === 1
              ? brandBounds.left - titleBounds.left
              : brandBounds.right - titleBounds.right,
          y:
            brandBounds.top +
            (brandBounds.height - titleBounds.height * scale) / 2 -
            titleBounds.top,
          scale,
        };
      };
      const teamTextTargets = [
        ".team-header",
        ".team-member-label",
        ".team-member h3",
        ".team-role",
        ".team-copy",
      ]
        .map((selector) => teamPanel.querySelector<HTMLElement>(selector))
        .filter((target): target is HTMLElement => target !== null);

      if (!mobileLayout) getBrandTransform();
      gsap.set(detailPanel, { xPercent: inlineDirection * 105, autoAlpha: 0 });
      gsap.set(teamPanel, { autoAlpha: 0 });
      gsap.set(teamTextTargets, {
        xPercent: inlineDirection * 16,
        autoAlpha: 0,
      });

      const timeline = gsap.timeline({
        defaults: { ease: "none", force3D: true },
        scrollTrigger: {
          id: "about-scroll-story",
          trigger: experience,
          scroller: scroller ?? undefined,
          start: "top top",
          end: () =>
            `+=${(scroller?.clientHeight ?? window.innerHeight) * (mobileLayout ? 4.0 : 7.5)}`,
          pin: true,
          pinSpacing: true,
          scrub: mobileLayout ? 0.35 : 0.55,
          anticipatePin: 1,
          fastScrollEnd: true,
          preventOverlaps: "about-story",
          invalidateOnRefresh: true,
          onUpdate: (trigger) => {
            const progress = trigger.progress;
            onProgress(
              progress,
              progress >= teamRevealAt / timelineEnd && progress < 1,
            );
          },
        },
      });

      if (mobileLayout) {
        timeline
          .to(
            heroTitle,
            {
              y: () => Math.max(56, window.innerHeight * 0.12),
              autoAlpha: 0,
              duration: 0.16,
              ease: "power2.inOut",
            },
            0,
          )
          .to(
            statementPanel,
            { autoAlpha: 1, duration: 0.18, ease: "power2.out" },
            0.08,
          )
          .to(scrollCue, { autoAlpha: 0, duration: 0.06 }, 0.02);
      } else {
        timeline
          .to(
            heroTitle,
            {
              x: () => getBrandTransform().x,
              y: () => getBrandTransform().y,
              scale: () => getBrandTransform().scale,
              duration: 0.06,
              ease: "back.inOut(1.7)",
            },
            0,
          )
          .to(
            statementPanel,
            { autoAlpha: 1, duration: 0.16, ease: "power2.out" },
            0.04,
          )
          .to(heroTitle, { autoAlpha: 0, duration: 0.01 }, 0.06)
          .to(scrollCue, { autoAlpha: 0, duration: 0.025 }, 0.025);
      }

      timeline
        .to(
          statementPanel,
          { y: -18, autoAlpha: 0, duration: 0.16, ease: "power2.inOut" },
          0.42,
        )
        .to(detailPanel, { xPercent: 0, autoAlpha: 1, duration: 0.14 }, 0.61)
        .to(
          detailPanel,
          { xPercent: inlineDirection * -24, autoAlpha: 0, duration: 0.12 },
          detailExitAt,
        )
        .to(teamPanel, { autoAlpha: 1, duration: 0.1 }, teamRevealAt)
        .to(
          teamTextTargets,
          { xPercent: 0, autoAlpha: 1, duration: 0.12, stagger: 0.025 },
          teamRevealAt + 0.04,
        )
        .to(teamPanel, { autoAlpha: 1, duration: 0.04 }, 1.48)
        .to(
          teamPanel,
          { autoAlpha: 1, duration: teamHoldDuration },
          teamHoldStartsAt,
        );
    }, experience);

    let lastWidth = window.innerWidth;
    const refresh = (): void => {
      if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
      refreshFrame = window.requestAnimationFrame(() => {
        refreshFrame = window.requestAnimationFrame(() => {
          ScrollTrigger.getById("about-scroll-story")?.refresh();
          ScrollTrigger.refresh();
        });
      });
    };

    const handleResize = (): void => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      refresh();
    };

    refresh();
    void document.fonts.ready.then(refresh);
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      window.removeEventListener("resize", handleResize);
      if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
      ScrollTrigger.getById("about-scroll-story")?.kill();
      context.revert();
    };
  });

  return () => {
    ScrollTrigger.getById("about-scroll-story")?.kill();
    if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
    matchMedia.revert();
  };
}
