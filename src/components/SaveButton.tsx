"use client";

import { useEffect, useState } from "react";

export function SaveButton({ slug, saved, onChange, label = "Save" }: { slug: string; saved?: boolean; onChange?: (saved: boolean) => void; label?: string }) {
  const [on, setOn] = useState(Boolean(saved));
  useEffect(() => { setOn(Boolean(saved)); }, [saved]);
  useEffect(() => {
    if (saved !== undefined) return;
    fetch("/api/shortlist").then((res) => res.json()).then((data: { slugs?: string[] }) => {
      setOn(Boolean(data.slugs?.includes(slug)));
    }).catch(() => undefined);
  }, [slug, saved]);

  async function toggle() {
    const next = !on;
    setOn(next);
    const res = await fetch("/api/shortlist", {
      method: next ? "POST" : "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ slug }),
    });
    if (!res.ok) setOn(!next);
    else onChange?.(next);
  }

  return (
    <button className={`save-btn ${on ? "on" : ""}`} type="button" aria-pressed={on} onClick={() => void toggle()}>
      {on ? "Saved" : label}
    </button>
  );
}
