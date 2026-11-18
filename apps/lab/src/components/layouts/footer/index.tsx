import { mulverse } from "@mulverse/content/company";
import { ArrowUpRight } from "lucide-react";
import { m } from "@/lib/paraglide/messages.js";
import { useLocale } from "@/lib/providers/locale-provider";

type FooterProps = {
  worldCount: number;
  onContactClick: () => void;
};

const socialLinks = mulverse.socialLinks.filter((link) => link.name !== "Website");

export function Footer({ worldCount, onContactClick }: FooterProps) {
  useLocale();
  const year = new Date().getFullYear();

  return (
    <footer className="lab-footer">
      <div className="lab-footer__identity">
        <span className="lab-footer__eyebrow">{m.lab_section_label()}</span>
        <p>
          {m.lab_playground()} <span>·</span> {m.lab_research_collection()} <span>·</span>{" "}
          {m.lab_experiments()}
        </p>
        <small>
          {m.lab_worlds_count({ count: String(worldCount).padStart(2, "0") })} <span>·</span> © {year} MULVERSE
        </small>
      </div>

      <nav className="lab-footer__socials" aria-label={m.footer_follow_mulverse()}>
        <span className="lab-footer__eyebrow">{m.lab_follow()}</span>
        <div>
          {socialLinks.map((link) => (
            <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer">
              {link.name.toUpperCase()} <ArrowUpRight aria-hidden="true" />
            </a>
          ))}
        </div>
      </nav>

      <div className="lab-footer__contact">
        <span className="lab-footer__eyebrow">{m.lab_nav_contact()}</span>
        <button type="button" onClick={onContactClick}>
          hello@mulverse.com <ArrowUpRight aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}
