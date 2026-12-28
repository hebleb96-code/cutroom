"use client";

const FALLBACK = "/images/editorial/fabric-bolts.jpg";

export function PhotoStrip({ shots, label }: { shots: string[]; label: string }) {
  const shown = shots.length ? shots.slice(0, 3) : [FALLBACK];
  return (
    <div className="fabric-strip" aria-label={label}>
      {shown.map((src) => (
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          onError={(event) => {
            if (event.currentTarget.src.endsWith(FALLBACK)) return;
            event.currentTarget.src = FALLBACK;
          }}
        />
      ))}
    </div>
  );
}
