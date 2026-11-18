import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { m } from "@/lib/paraglide/messages.js";
import { FlipText } from "@/components/ui/flip-text";

type HeaderNavigationProps = {
  onAboutClick: () => void;
  onContactClick: () => void;
  showBack?: boolean;
};

export function HeaderNavigation({ onAboutClick, onContactClick, showBack = false }: HeaderNavigationProps) {
  return (
    <nav className="lab-header__nav" aria-label={m.lab_main_navigation()}>
      <button type="button" onClick={onAboutClick}>
        <FlipText>{m.lab_nav_about()}</FlipText>
      </button>
      <button type="button" onClick={onContactClick}>
        <FlipText>{m.lab_nav_contact()}</FlipText>
      </button>
      <a href="https://www.mulverse.com" target="_blank" rel="noopener noreferrer">
        <FlipText>{m.lab_external_link()}</FlipText> <ArrowUpRight aria-hidden="true" />
      </a>
      {showBack && (
        <Link className="lab-header__back" to="/">
          <ArrowLeft aria-hidden="true" />
          <FlipText>{m.lab_about_return()}</FlipText>
        </Link>
      )}
    </nav>
  );
}
