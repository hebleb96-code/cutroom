"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

const PLACES = [
  { href: "/advisor", label: "AI Fabric Advisor", hint: "Page" },
  { href: "/estimator", label: "Cost Estimator", hint: "Page" },
  { href: "/claim", label: "Claim Profile", hint: "Page" },
  { href: "/fabrics", label: "Fabric stores", hint: "Page" },
  { href: "/manufacturers", label: "Manufacturers", hint: "Page" },
  { href: "/designers", label: "Designers", hint: "Page" },
];

type Hit = { href: string; label: string; hint: string };

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [suppliers, setSuppliers] = useState<Hit[]>([]);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    setQ("");
    setActive(0);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(() => {
      fetch(`/api/suppliers?q=${encodeURIComponent(q)}`).then((res) => res.json()).then((data: { suppliers?: { slug: string; name: string; role: string; location: string }[] }) => {
        setSuppliers((data.suppliers ?? []).map((row) => ({
          href: `/marketplace/${row.slug}`,
          label: row.name,
          hint: `${row.role.replaceAll("_", " ")} · ${row.location}`,
        })));
      }).catch(() => setSuppliers([]));
    }, 120);
    return () => window.clearTimeout(handle);
  }, [open, q]);

  const hits = useMemo(() => {
    const pages = PLACES.filter((place) => !q || place.label.toLowerCase().includes(q.toLowerCase()));
    return [...pages, ...suppliers];
  }, [q, suppliers]);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <>
      <button className="btn ghost goto-btn" type="button" onClick={() => setOpen(true)}>Go to… ⌘K</button>
      {open ? (
        <div className="palette-backdrop" onClick={() => setOpen(false)}>
          <div className="palette" role="dialog" aria-modal="true" aria-label="Go to" onClick={(event) => event.stopPropagation()}>
            <input
              ref={inputRef}
              value={q}
              onChange={(event) => { setQ(event.target.value); setActive(0); }}
              placeholder="Search a store, factory, designer, or page"
              aria-label="Search"
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") { event.preventDefault(); setActive((value) => Math.min(hits.length - 1, value + 1)); }
                if (event.key === "ArrowUp") { event.preventDefault(); setActive((value) => Math.max(0, value - 1)); }
                if (event.key === "Enter" && hits[active]) go(hits[active].href);
              }}
            />
            <ul>
              {hits.map((hit, index) => (
                <li key={`${hit.href}-${hit.label}`}>
                  <button className={index === active ? "on" : ""} type="button" onClick={() => go(hit.href)}>
                    <span>{hit.label}</span>
                    <span className="small muted">{hit.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </>
  );
}
