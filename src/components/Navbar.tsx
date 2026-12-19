import type { ApiState } from "../api";

interface NavbarProps {
  apiState: ApiState;
}

const NAV_LINKS = [
  { href: "#overview", label: "Overview" },
  { href: "#detect", label: "Detect" },
  { href: "#workflow", label: "Workflow" },
  { href: "#contact", label: "Contact" },
];

export function HelmetMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M6.4 19.6c0-6 3.8-9.9 9.6-9.9s9.6 3.9 9.6 9.9v1.1H6.4v-1.1Z" fill="currentColor" />
      <path
        d="M13 11.4c.6-2.3 1.7-3.6 3-3.6s2.4 1.3 3 3.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <rect x="4" y="21.2" width="24" height="4.2" rx="2.1" fill="currentColor" />
    </svg>
  );
}

export default function Navbar({ apiState }: NavbarProps) {
  const statusLabel =
    apiState === "online" ? "API online" : apiState === "checking" ? "Checking API" : "API offline";

  return (
    <header className="site-header">
      <nav className="nav container" aria-label="Primary navigation">
        <a className="brand" href="#top" aria-label="Hard Hat Detection — back to top">
          <span className="brand__mark" aria-hidden="true">
            <HelmetMark />
          </span>
          <span className="brand__name">
            Hard Hat <span>Detection</span>
          </span>
        </a>

        <div className="nav__links">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </div>

        <a
          className={`api-pill api-pill--${apiState}`}
          href="#overview"
          aria-label={`API status: ${statusLabel}`}
          title={statusLabel}
        >
          <span className="api-pill__dot" aria-hidden="true" />
          <span className="api-pill__text">{statusLabel}</span>
        </a>
      </nav>
    </header>
  );
}
