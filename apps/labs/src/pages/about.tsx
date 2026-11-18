import { mulverse } from "@mulverse/content/company";
import { ArrowDown, ArrowLeft, ArrowUpRight } from "lucide-react";
import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ContactDrawer } from "@/components/contact-drawer";
import { Headers } from "@/components/layouts/headers";
import { MouseFluidTrail } from "@/components/mouse-fluid-trail";
import { TextScramble } from "@/components/ui/text-scramble";
import { m } from "@/lib/paraglide/messages.js";
import { useLocale } from "@/lib/providers/locale-provider";
import { AboutParticleField } from "./about-particle-field";

gsap.registerPlugin(ScrollTrigger);

const questions = [
  { eyebrow: m.lab_about_question_one, answer: m.lab_about_answer_one },
  { eyebrow: m.lab_about_question_two, answer: m.lab_about_answer_two },
  { eyebrow: m.lab_about_question_three, answer: m.lab_about_answer_three },
] as const;

export default function AboutPage() {
  const { locale } = useLocale();
  const navigate = useNavigate();
  const scrollerRef = React.useRef<HTMLElement>(null);
  const [revealedQuestions, setRevealedQuestions] = React.useState<Set<number>>(() => new Set());
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);
  const closeDrawer = React.useCallback(() => setIsDrawerOpen(false), []);

  React.useEffect(() => {
    document.title = m.about_page_title({ company: "Mulverse Labs" });
    scrollerRef.current?.scrollTo({ top: 0 });
  }, [locale]);

  React.useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;

    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-about-question]"));
    if (!("IntersectionObserver" in window)) {
      setRevealedQuestions(new Set(targets.map((target) => Number(target.dataset.aboutQuestion))));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setRevealedQuestions((current) => {
          const next = new Set(current);
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const index = Number((entry.target as HTMLElement).dataset.aboutQuestion);
            if (Number.isInteger(index)) next.add(index);
          }
          return next;
        });
      },
      { root, threshold: 0.18 },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  React.useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".lab-about__faq").forEach((item, index) => {
        const label = item.querySelector<HTMLElement>(".lab-about__question");
        const answer = item.querySelector<HTMLElement>(".lab-about__answer");
        if (!label || !answer) {
          throw new Error(`About question ${index + 1} is missing its label or answer.`);
        }

        gsap.fromTo(
          [label, answer],
          { y: 34, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.85,
            stagger: 0.09,
            ease: "power3.out",
            scrollTrigger: {
              trigger: item,
              scroller,
              start: "top 82%",
              toggleActions: "play none none reverse",
              invalidateOnRefresh: true,
            },
          },
        );
      });

      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("resize", refresh, { passive: true });
      void document.fonts.ready.then(refresh);
      return () => window.removeEventListener("resize", refresh);
    }, scroller);

    return () => context.revert();
  }, []);

  const expertise = [
    m.lab_about_expertise_one(),
    m.lab_about_expertise_two(),
    m.lab_about_expertise_three(),
    m.lab_about_expertise_four(),
  ];

  return (
    <>
      <Headers
        viewMode="grid"
        onViewModeChange={() => {}}
        onAboutClick={() => navigate("/about")}
        onContactClick={() => setIsDrawerOpen(true)}
        showViewMode={false}
        showBack
      />
      <main ref={scrollerRef} className="lab-about">
        <section className="lab-about__hero" aria-labelledby="lab-about-title">
          <AboutParticleField />
          <div className="lab-about__hero-vignette" aria-hidden="true" />
          <div className="lab-about__hero-sphere" aria-hidden="true" />

          <div className="lab-about__hero-content">
            <p className="lab-about__hero-label">{m.lab_about_hero_eyebrow()}</p>
            <h1 id="lab-about-title">
              <span>
                <TextScramble text={m.about_title_line_one()} />
              </span>
              <span>
                <TextScramble text={m.about_title_line_two()} delay={120} />
              </span>
            </h1>
            <ul className="lab-about__expertise" aria-label={m.lab_about_focus_eyebrow()}>
              {expertise.map((item) => (
                <li key={item}>
                  <ArrowRightMark />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <a className="lab-about__scroll-cue" href="#lab-about-content">
            <span>{m.about_scroll_to_explore()}</span>
            <ArrowDown aria-hidden="true" />
          </a>
        </section>

        <section id="lab-about-content" className="lab-about__content">
          {questions.map((question, index) => (
            <article
              className={`lab-about__faq lab-about__faq--${index + 1}`}
              data-about-question={index}
              key={question.eyebrow()}
            >
              <h2 className="lab-about__question">
                <TextScramble
                  text={question.eyebrow()}
                  active={revealedQuestions.has(index)}
                  duration={620}
                />
              </h2>
              <p className="lab-about__answer">
                <TextScramble
                  text={question.answer()}
                  active={revealedQuestions.has(index)}
                  duration={840}
                  delay={100}
                />
              </p>
            </article>
          ))}
        </section>

        <footer className="lab-about__footer">
          <div className="lab-about__footer-brand">
            <span className="lab-about__footer-label">{m.lab_section_label()}</span>
            <p>{m.company_tagline()}</p>
          </div>
          <nav className="lab-about__footer-socials" aria-label={m.footer_follow_mulverse()}>
            <span className="lab-about__footer-label">{m.lab_follow()}</span>
            {mulverse.socialLinks
              .filter((link) => link.name !== "Website")
              .map((link) => (
                <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.name.toUpperCase()} <ArrowUpRight aria-hidden="true" />
                </a>
              ))}
          </nav>
          <div className="lab-about__footer-contact">
            <span className="lab-about__footer-label">{m.lab_nav_contact()}</span>
            <button type="button" onClick={() => setIsDrawerOpen(true)}>
              hello@mulverse.com <ArrowUpRight aria-hidden="true" />
            </button>
          </div>
          <div className="lab-about__footer-bottom">
            <span>© {new Date().getFullYear()} MULVERSE</span>
            <Link to="/">
              <ArrowLeft aria-hidden="true" /> {m.lab_about_return()}
            </Link>
          </div>
        </footer>
      </main>
      <MouseFluidTrail />
      <ContactDrawer open={isDrawerOpen} onClose={closeDrawer} />
    </>
  );
}

function ArrowRightMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
      <path d="M2 8h11M8 3l5 5-5 5" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}
