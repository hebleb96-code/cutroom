"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CommandPalette } from "@/components/CommandPalette";

const links = [
  ["/", "Home"],
  ["/fabrics", "Fabrics"],
  ["/manufacturers", "Manufacturers"],
  ["/designers", "Designers"],
  ["/advisor", "Advisor"],
  ["/studio", "Studio"],
  ["/estimator", "Cost Estimator"],
  ["/jobs", "Post a project"],
  ["/projects", "Projects"],
  ["/learn", "Learn"],
  ["/pricing", "Pricing"],
] as const;

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link href="/" className="wordmark" aria-label="CutRoom home">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M1.5 1.5h13v5.4L11.2 8l3.3 1.1v5.4h-13z" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
          CUTROOM
        </Link>
        <CommandPalette />
        <button className="btn ghost menu-btn" type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)}>Menu</button>
        <nav className={`nav ${open ? "open" : ""}`}>
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={() => setOpen(false)}>{label}</Link>
          ))}
          <Link href="/claim" onClick={() => setOpen(false)}>List / Claim Your Factory</Link>
        </nav>
      </div>
    </header>
  );
}
