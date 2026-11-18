import { mulverse } from "@mulverse/content/company";
import { ArrowUpRight, X } from "lucide-react";
import * as React from "react";
import { LabBrand } from "@/components/lab-brand";
import { m } from "@/lib/paraglide/messages.js";
import { useLocale } from "@/lib/providers/locale-provider";

type ContactDrawerProps = {
  open: boolean;
  onClose: () => void;
};

const socialLinks = mulverse.socialLinks.filter((link) => link.name !== "Website");
const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ContactDrawer({ open, onClose }: ContactDrawerProps) {
  useLocale();
  const panelRef = React.useRef<HTMLElement>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);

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
          <LabBrand label={m.lab_brand_home()} />
          <button ref={closeButtonRef} className="lab-drawer__close" type="button" aria-label={m.lab_close_panel()} onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="lab-drawer__content">
          <section className="lab-drawer__about" aria-labelledby="lab-drawer-title">
            <span className="lab-footer__eyebrow">{m.lab_section_label()}</span>
            <h2 id="lab-drawer-title">
              {m.lab_playground()}
              <br />
              {m.lab_research_collection()}
              <br />
              {m.lab_experiments()}
            </h2>
            <p>{m.company_tagline()}</p>
            <p>{m.about_description()}</p>
          </section>

          <nav className="lab-drawer__follow" aria-label={m.footer_follow_mulverse()}>
            <span className="lab-footer__eyebrow">{m.lab_follow()}</span>
            {socialLinks.map((link) => (
              <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer">
                {link.name.toUpperCase()} <ArrowUpRight aria-hidden="true" />
              </a>
            ))}
          </nav>

          <section className="lab-drawer__contact" aria-labelledby="lab-drawer-contact">
            <span className="lab-footer__eyebrow">{m.lab_nav_contact()}</span>
            <h3 id="lab-drawer-contact">{m.lab_contact_prompt()}</h3>
            <a href="mailto:hello@mulverse.com">
              hello@mulverse.com <ArrowUpRight aria-hidden="true" />
            </a>
            <a href="mailto:business@mulverse.com">
              business@mulverse.com <ArrowUpRight aria-hidden="true" />
            </a>
          </section>
        </div>

        <footer className="lab-drawer__bottom">
          <span>© {new Date().getFullYear()} MULVERSE</span>
          <span>{m.lab_infinite_solutions()}</span>
        </footer>
      </section>
    </div>
  );
}
