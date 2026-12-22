"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { TechFlat } from "@/components/TechFlat";
import { EDITORIAL, ROLE_PHOTOS, STAGE_PHOTOS } from "@/lib/media";
import { ROLES, STAGES } from "@/lib/types";

export type RailSwatch = { id: string; name: string; fiber: string; retailer: string; price: string | null; src: string };
export type RoleMeta = { id: string; label: string; blurb: string; count: number; moq: string; lead: string };

export function SwatchRail({ swatches }: { swatches: RailSwatch[] }) {
  const loop = useMemo(() => [...swatches, ...swatches], [swatches]);
  return (
    <div className="marquee" aria-label="Cloth Hunt fabric swatches">
      <div className="marquee-track">
        {loop.map((swatch, i) => (
          <Link
            key={`${swatch.id}-${i}`}
            href={`/studio?brief=${encodeURIComponent(`Specify ${swatch.name} from ${swatch.retailer}. ${swatch.fiber}${swatch.price ? `. ${swatch.price}` : ""}.`)}`}
            className="swatch-card"
          >
            <img src={swatch.src} alt="" width={260} height={325} />
            <h3>{swatch.name}</h3>
            <p>{swatch.retailer}</p>
            <p className="spec small">{swatch.fiber}{swatch.price ? ` · ${swatch.price}` : ""}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function StageRail({ swatches }: { swatches: RailSwatch[] }) {
  return (
    <div className="stage-rail">
      {STAGES.map((stage, i) => {
        const swatch = swatches[i % Math.max(swatches.length, 1)];
        return (
          <article key={stage.n} className="stage-panel" id={`home-stage-${stage.n}`}>
            <div className="stage-visual">
              <img className="stage-photo" src={STAGE_PHOTOS[i]} alt="" width={420} height={525} />
              {swatch ? <img className="stage-swatch" src={swatch.src} alt="" /> : null}
            </div>
            <p className="spec small">{stage.time}</p>
            <h3>{stage.name}</h3>
            <p>{stage.deliverable}</p>
            <p className="muted small">Hire {ROLES.find((r) => r.id === stage.role)?.label}. {stage.cost}</p>
          </article>
        );
      })}
    </div>
  );
}

export function SketchSlider() {
  const [cut, setCut] = useState(54);
  const ref = useRef<HTMLDivElement>(null);

  function move(clientX: number) {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setCut(Math.min(88, Math.max(18, ((clientX - box.left) / box.width) * 100)));
  }

  return (
    <div
      className="split"
      ref={ref}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        move(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.buttons) move(e.clientX);
      }}
    >
      <img src={EDITORIAL.sample} alt="Finished samples on the studio rail" />
      <div className="flat-layer" style={{ clipPath: `inset(0 ${100 - cut}% 0 0)` }}>
        <TechFlat kind="hoodie" side="front" />
      </div>
      <div className="split-handle" style={{ left: `${cut}%` }} />
    </div>
  );
}

export function RoleIndex({ roles }: { roles: RoleMeta[] }) {
  const [active, setActive] = useState(roles[0]?.id ?? ROLES[0].id);
  const role = roles.find((item) => item.id === active) ?? roles[0];
  if (!role) return null;

  return (
    <div className="role-index">
      <div>
        {roles.map((item) => (
          <Link
            key={item.id}
            href={`/marketplace?role=${item.id}`}
            className={`role-row ${active === item.id ? "on" : ""}`}
            onMouseEnter={() => setActive(item.id)}
            onFocus={() => setActive(item.id)}
          >
            <span>
              <strong className="display" style={{ fontSize: 28 }}>{item.label}</strong>
              <span className="muted" style={{ display: "block" }}>{item.blurb}</span>
            </span>
            <span className="role-meta">
              <span className="spec">{item.count}</span>
              <span>{item.moq}</span>
              <span>{item.lead}</span>
            </span>
          </Link>
        ))}
      </div>
      <div className="role-frame">
        <img src={ROLE_PHOTOS[role.id]} alt="" width={520} height={650} />
        <p style={{ marginTop: 10 }}>{role.label}</p>
      </div>
    </div>
  );
}
