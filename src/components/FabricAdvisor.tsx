"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { PhotoStrip } from "@/components/PhotoStrip";
import { telHref } from "@/lib/phone";
import { EDITORIAL } from "@/lib/media";

type Match = {
  fabricId: string;
  fabricName: string;
  fiber: string;
  price: string | null;
  fabricUrl: string;
  swatch: string | null;
  supplierSlug: string | null;
  supplierName: string;
  location: string | null;
  phone: string | null;
  website: string | null;
  why: string;
};

type Result = {
  mode: "vision" | "catalog";
  note: string | null;
  reply: string;
  garment: { silhouette: string; fiberWeave: string; weightGsm: string; drapeStructure: string };
  yardage: string;
  lining: string;
  interfacing: string;
  trims: string[];
  tip: string;
  photo: { colors: string[]; brightness: string } | null;
  matches: Match[];
  houses?: { slug: string; name: string; location: string | null; phone: string | null; website: string | null; photos: string[] }[];
};

type ChatMessage = { role: "user" | "assistant"; content: string };

const EXAMPLES = [
  "Bias-cut silk slip dress for summer",
  "Structured cropped wool blazer",
  "Heavyweight boxy streetwear tee",
  "Tiered resort linen maxi skirt",
];

const CHIPS = [
  { key: "hand", value: "drape", label: "Drape" },
  { key: "hand", value: "structured", label: "Structured" },
  { key: "stretch", value: "stretch", label: "Stretch" },
  { key: "stretch", value: "woven", label: "Woven" },
  { key: "budget", value: "under-25", label: "Under $25/yd" },
  { key: "budget", value: "under-50", label: "Under $50/yd" },
  { key: "season", value: "summer", label: "Summer" },
  { key: "season", value: "winter", label: "Winter" },
] as const;

async function prepareImage(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Use a JPG, PNG, or WebP photo.");
  }
  if (file.size > 8_000_000) throw new Error("Choose a photo under 8 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not read the photo.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.84);
}

export function FabricAdvisor() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [image, setImage] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function takeFile(file: File | undefined) {
    if (!file) return;
    try {
      setImage(await prepareImage(file));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read that photo.");
    }
  }

  async function send(text: string) {
    const content = text.trim();
    if (content.length < 3 && !image) {
      setError("Describe the garment, or add a reference photo.");
      return;
    }
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: content || "Recommend fabric for the garment in this photo." }];
    setMessages(nextMessages);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/fabric-advisor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: nextMessages, image, preferences: prefs }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "The advisor could not answer.");
      setResult(data as Result);
      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The advisor could not answer.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="advisor">
      <div className="advisor-desk">
        <div className="ticket">
          <p className="quiet">Quick starts</p>
          <div className="chips" style={{ marginBottom: 14 }}>
            {EXAMPLES.map((example) => (
              <button key={example} className="chip" type="button" onClick={() => setDraft(example)}>{example}</button>
            ))}
          </div>
          <p className="quiet">Refine</p>
          <div className="chips" style={{ marginBottom: 14 }}>
            {CHIPS.map((chip) => (
              <button
                key={chip.label}
                className={`chip ${prefs[chip.key] === chip.value ? "on" : ""}`}
                type="button"
                onClick={() => setPrefs((current) => ({ ...current, [chip.key]: current[chip.key] === chip.value ? "" : chip.value }))}
              >
                {chip.label}
              </button>
            ))}
          </div>
          <label className="quiet" htmlFor="advisor-brief">What are you making?</label>
          <textarea
            id="advisor-brief"
            className="note"
            rows={4}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Bias-cut silk slip dress for summer"
          />
          <div
            className={`advisor-drop ${dragging ? "on" : ""}`}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              void takeFile(event.dataTransfer.files[0]);
            }}
          >
            {image ? (
              <div className="advisor-preview">
                <img src={image} alt="Reference photo preview" />
                <div className="row-actions">
                  <button className="btn ghost" type="button" onClick={() => inputRef.current?.click()}>Replace photo</button>
                  <button className="btn ghost" type="button" onClick={() => setImage(null)}>Remove photo</button>
                </div>
              </div>
            ) : (
              <button className="advisor-drop-btn" type="button" onClick={() => inputRef.current?.click()}>
                Drop a garment photo, sketch, or moodboard, or click to upload. JPG, PNG, or WebP.
              </button>
            )}
            <input
              ref={inputRef}
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => { void takeFile(event.target.files?.[0]); event.target.value = ""; }}
            />
          </div>
          <button className="btn accent" type="button" disabled={busy} onClick={() => void send(draft)}>
            {busy ? "Reading the cloth…" : messages.length ? "Ask a follow-up" : "Ask the advisor"}
          </button>
          {error ? <p className="muted">{error}</p> : null}
        </div>

        {messages.length ? (
          <ol className="advisor-thread">
            {messages.map((message, index) => (
              <li key={`${message.role}-${index}`} className={message.role}>
                <p className="quiet">{message.role === "user" ? "You" : "Advisor"}</p>
                <p>{message.content}</p>
              </li>
            ))}
          </ol>
        ) : null}
      </div>

      {result ? (
        <section className="advisor-result">
          {result.note ? <p className="preview-note">{result.note}</p> : null}
          <h2>Cloth reading</h2>
          <p>{result.reply}</p>
          <div className="spec-list">
            <div><span className="quiet">Silhouette</span><span>{result.garment.silhouette}</span></div>
            <div><span className="quiet">Fiber and weave</span><span>{result.garment.fiberWeave}</span></div>
            <div><span className="quiet">Weight</span><span>{result.garment.weightGsm}</span></div>
            <div><span className="quiet">Drape and structure</span><span>{result.garment.drapeStructure}</span></div>
            <div><span className="quiet">Yardage</span><span>{result.yardage}</span></div>
            <div><span className="quiet">Lining</span><span>{result.lining}</span></div>
            <div><span className="quiet">Interfacing</span><span>{result.interfacing}</span></div>
            <div><span className="quiet">Trims</span><span>{result.trims.join(", ")}</span></div>
          </div>
          {result.photo ? <p className="small muted">Photo reading: {result.photo.brightness}, {result.photo.colors.join(", ")}.</p> : null}
          <p>{result.tip}</p>
          <h2>Catalog matches</h2>
          <div className="listing-grid">
            {result.matches.map((match) => (
              <article className="listing" key={match.fabricId}>
                <div className="media"><img src={match.swatch ?? EDITORIAL.bolts} alt="" /></div>
                <div>
                  <p className="meta"><i />{match.supplierName}</p>
                  <h3>{match.fabricName}</h3>
                  <p className="spec small">{match.fiber}{match.price ? ` · ${match.price}` : ""}</p>
                  {match.location ? <p className="small muted">{match.location}</p> : null}
                  {match.phone ? <p className="small"><a className="text-link" href={telHref(match.phone)}>{match.phone}</a></p> : null}
                  {match.website ? <p className="small"><a className="text-link" href={match.website} target="_blank" rel="noopener noreferrer">{match.website}</a></p> : null}
                  <p className="small">{match.why}</p>
                  <div className="row-actions" style={{ marginTop: 8 }}>
                    {match.supplierSlug ? <Link className="btn ghost" href={`/marketplace/${match.supplierSlug}`}>Open supplier</Link> : null}
                    <a className="text-link" href={match.fabricUrl} target="_blank" rel="noopener noreferrer">Shop link</a>
                    <Link className="btn ghost" href={`/studio?brief=${encodeURIComponent(`Use ${match.fabricName} (${match.fiber}) from ${match.supplierName}.`)}`}>Use in studio</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {result.houses?.length ? (
            <>
              <h2>NYC suppliers</h2>
              <div className="listing-grid">
                {result.houses.map((house) => (
                  <article className="source-card" key={house.slug}>
                    <PhotoStrip shots={house.photos} label={`${house.name} examples`} />
                    <h3><Link href={`/marketplace/${house.slug}`}>{house.name}</Link></h3>
                    {house.location ? <p className="small muted">{house.location}</p> : null}
                    {house.phone ? <p className="small"><a className="text-link" href={telHref(house.phone)}>{house.phone}</a></p> : null}
                    {house.website ? <p className="small"><a className="text-link" href={house.website} target="_blank" rel="noopener noreferrer">{house.website}</a></p> : null}
                  </article>
                ))}
              </div>
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
