"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/board", label: "Board" },
  { href: "/meetings", label: "Meetings" },
  { href: "/contributions", label: "Contributions" },
  { href: "/members", label: "Members" },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="flex items-center gap-1">
      {LINKS.map((link) => {
        const active =
          pathname === link.href || pathname.startsWith(link.href + "/");
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              active
                ? "bg-[var(--series-1)]/10 text-[var(--series-1)]"
                : "text-ink-secondary hover:bg-background"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
