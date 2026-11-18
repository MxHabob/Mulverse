import { mulverse } from "@mulverse/content/company";
import { X } from "lucide-react";
import * as React from "react";
import { m } from "@/lib/paraglide/messages.js";
import { useLocale } from "@/lib/providers/locale-provider";

type ContactDrawerProps = {
  open: boolean;
  onClose: () => void;
};

const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ContactDrawer({ open, onClose }: ContactDrawerProps) {
  useLocale();
  const panelRef = React.useRef<HTMLElement>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);
  const [email, setEmail] = React.useState("");
  const [subscribed, setSubscribed] = React.useState(false);
  const [time, setTime] = React.useState(() => new Date());

  React.useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  React.useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(focusableSelector));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [open, onClose]);

  return (
    <div className={`lab-drawer${open ? " is-open" : ""}`} aria-hidden={!open} inert={!open}>
      <button
        className="lab-drawer__backdrop"
        type="button"
        aria-label={m.lab_close_drawer()}
        tabIndex={-1}
        onClick={onClose}
      />
      <section ref={panelRef} className="lab-drawer__panel" role="dialog" aria-modal={open} aria-labelledby="lab-drawer-title">
        <div className="lab-drawer__top">
          <a className="lab-drawer__brand" href="/" aria-label={m.lab_brand_home()}>
            MULVERSE<span>:</span>LABS
          </a>
          <button ref={closeButtonRef} className="lab-drawer__close" type="button" aria-label={m.lab_close_panel()} onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="lab-drawer__content">
          <div className="lab-drawer__area">
            <span className="lab-drawer__eyebrow">{m.lab_section_label()}</span>
          </div>

          <section className="lab-drawer__about" aria-labelledby="lab-drawer-title">
            <h2 id="lab-drawer-title">
              {m.lab_playground().toUpperCase()}
              <br />
              {m.lab_research_collection().toUpperCase()}
              <br />
              {m.lab_experiments().toUpperCase()}
            </h2>
          </section>

          <nav className="lab-drawer__follow" aria-label={m.footer_follow_mulverse()}>
            <span className="lab-drawer__eyebrow">{m.lab_follow()}</span>
            {mulverse.socialLinks.filter((link) => link.name !== "Website").map((link) => (
              <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer">
                {link.name.toUpperCase()}
              </a>
            ))}
          </nav>

          <section className="lab-drawer__newsletter" aria-labelledby="lab-drawer-newsletter">
            <span className="lab-drawer__eyebrow">NEWSLETTER</span>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (email.trim()) setSubscribed(true);
              }}
            >
              <span className="lab-drawer__newsletter-title">
                {subscribed ? "THANK YOU" : "SUBSCRIBE"}
                {!subscribed && <small> (YOU MAY OPT OUT ANYTIME)</small>}
              </span>
              <label className="lab-drawer__email">
                <span className="sr-only">{m.footer_newsletter_email_aria()}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="EMAIL ADDRESS"
                  aria-label={m.footer_newsletter_email_aria()}
                  required
                />
                <button type="submit" aria-label={m.footer_newsletter_submit_aria()}>
                  <span className={email.trim() ? "lab-drawer__submit-arrow" : ""} aria-hidden="true" />
                </button>
              </label>
            </form>
          </section>

          <section className="lab-drawer__contact" aria-labelledby="lab-drawer-contact">
            <span className="lab-drawer__eyebrow">{m.lab_nav_contact()}</span>
            <h3 id="lab-drawer-contact" className="sr-only">{m.lab_contact_prompt()}</h3>
            <a href="mailto:hello@mulverse.com">HELLO@MULVERSE.COM</a>
          </section>
        </div>

        <footer className="lab-drawer__bottom">
          <span className="lab-drawer__copyright">©{time.getFullYear()}</span>
          <div className="lab-drawer__division">
            <span>THE R&amp;D DIVISION</span>
            <span>
              OF CREATIVE STUDIO
              <i className="lab-drawer__wave" aria-hidden="true">
                <svg viewBox="0 0 160 10" preserveAspectRatio="none">
                  <path d="M0 5 C8 1 16 9 24 5 S40 1 48 5 S64 9 72 5 S88 1 96 5 S112 9 120 5 S136 1 144 5 S152 9 160 5" />
                  <path d="M160 5 C168 1 176 9 184 5 S200 1 208 5 S224 9 232 5 S248 1 256 5 S272 9 280 5 S296 1 304 5 S312 9 320 5" />
                </svg>
              </i>
              <b>↗ MULVERSE</b>
            </span>
          </div>
          <div className="lab-drawer__status">
            <time dateTime={time.toISOString()}>
              {time.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}
            </time>
            <span>{time.getHours() < 5 ? "GOOD NIGHT" : time.getHours() < 12 ? "GOOD MORNING" : time.getHours() < 18 ? "GOOD AFTERNOON" : "GOOD NIGHT"}</span>
          </div>
          <span className="lab-drawer__l-mark" aria-hidden="true">M</span>
        </footer>
      </section>
    </div>
  );
}
