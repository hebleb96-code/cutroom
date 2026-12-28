const ink = "#1C1916";
const seam = { fill: "none", stroke: ink, strokeWidth: 1.25, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const stitch = { fill: "none", stroke: ink, strokeWidth: 0.75, strokeDasharray: "2.4 1.8", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

type Box = { chestY: number; left: number; right: number; top: number; hem: number };

export function TechFlat({ kind, side = "front" }: { kind: string; side?: "front" | "back" }) {
  const shape = ["hoodie", "tee", "shirt", "dress", "jacket", "trousers"].includes(kind) ? kind : "hoodie";
  const box = BOXES[shape];
  const point = shape === "trousers" ? "Waist" : shape === "dress" ? "Bust" : "Chest";
  return (
    <svg viewBox="0 0 480 540" role="img" aria-label={`${shape} technical flat, ${side}`} className="tech-flat">
      <rect width="480" height="540" fill="#F6F3EC" />
      {shape === "hoodie" ? <Hoodie side={side} /> : null}
      {shape === "tee" ? <Tee side={side} /> : null}
      {shape === "shirt" ? <Shirt side={side} /> : null}
      {shape === "dress" ? <Dress side={side} /> : null}
      {shape === "jacket" ? <Jacket side={side} /> : null}
      {shape === "trousers" ? <Trousers side={side} /> : null}
      <Measures side={side} box={box} point={point} />
    </svg>
  );
}

const BOXES: Record<string, Box> = {
  hoodie: { chestY: 248, left: 148, right: 312, top: 172, hem: 448 },
  tee: { chestY: 230, left: 164, right: 296, top: 140, hem: 430 },
  shirt: { chestY: 236, left: 158, right: 302, top: 124, hem: 446 },
  dress: { chestY: 176, left: 186, right: 274, top: 108, hem: 470 },
  jacket: { chestY: 246, left: 152, right: 308, top: 136, hem: 452 },
  trousers: { chestY: 146, left: 138, right: 302, top: 104, hem: 470 },
};

function Measures({ side, box, point }: { side: "front" | "back"; box: Box; point: string }) {
  const x = 86;
  return (
    <g fill="none" stroke="#9E2A2B" strokeWidth="0.8">
      <line x1={box.left} y1={box.chestY} x2={box.right} y2={box.chestY} />
      <line x1={box.left} y1={box.chestY - 7} x2={box.left} y2={box.chestY + 7} />
      <line x1={box.right} y1={box.chestY - 7} x2={box.right} y2={box.chestY + 7} />
      <line x1={box.right} y1={box.chestY} x2={box.right + 28} y2={box.chestY} />
      <text x={box.right + 34} y={box.chestY + 4} fill="#9E2A2B" stroke="none" fontSize="12">{point}</text>
      <line x1={x} y1={box.top} x2={x} y2={box.hem} />
      <line x1={x - 7} y1={box.top} x2={x + 7} y2={box.top} />
      <line x1={x - 7} y1={box.hem} x2={x + 7} y2={box.hem} />
      <text x="16" y={(box.top + box.hem) / 2} fill="#9E2A2B" stroke="none" fontSize="12" transform={`rotate(-90 16 ${(box.top + box.hem) / 2})`}>Length</text>
      <text x="24" y="522" fill="#6E665C" stroke="none" fontSize="12">{side === "front" ? "FRONT" : "BACK"} · POM</text>
    </g>
  );
}

function Hoodie({ side }: { side: "front" | "back" }) {
  return (
    <g>
      <path {...seam} d="M168 168 C168 92 292 92 292 168 L276 188 C250 168 210 168 184 188 Z" />
      <path {...seam} d="M158 172 C138 164 104 188 82 236 L108 254 L148 198 V404 H312 V198 L352 254 L378 236 C356 188 322 164 302 172 C280 154 180 154 158 172 Z" />
      <path {...seam} d="M148 404 H312 V448 H148 Z" />
      <path {...stitch} d="M148 418 H312 M148 432 H312" />
      <path {...seam} d="M82 236 L108 254 L116 274 L86 258 Z" />
      <path {...seam} d="M378 236 L352 254 L344 274 L374 258 Z" />
      <path {...stitch} d="M148 198 C176 224 284 224 312 198" />
      {side === "front" ? (
        <>
          <path {...seam} d="M196 118 C208 142 252 142 264 118" />
          <path {...seam} d="M206 104 V136 M254 104 V136" />
          <path {...stitch} d="M196 136 C214 154 246 154 264 136" />
          <path {...seam} d="M176 268 H284 V338 H176 Z" />
          <path {...stitch} d="M176 338 H284" />
          <path {...seam} d="M214 268 V292 M246 268 V292" />
        </>
      ) : (
        <>
          <path {...seam} d="M230 188 V404" />
          <path {...stitch} d="M208 176 H252" />
        </>
      )}
    </g>
  );
}

function Tee({ side }: { side: "front" | "back" }) {
  return (
    <g>
      <path {...seam} d="M168 140 C168 112 292 112 292 140 L278 156 C258 140 202 140 182 156 Z" />
      <path {...seam} d="M164 148 L112 196 L136 214 L164 176 V400 H296 V176 L324 214 L348 196 L296 148 C278 132 182 132 164 148 Z" />
      <path {...stitch} d="M182 148 C198 168 262 168 278 148" />
      <path {...seam} d="M164 176 L136 214 M296 176 L324 214" />
      <path {...seam} d="M164 400 H296 V430 H164 Z" />
      {side === "back" ? <path {...seam} d="M230 156 V196" /> : <path {...stitch} d="M224 140 V156" />}
    </g>
  );
}

function Shirt({ side }: { side: "front" | "back" }) {
  return (
    <g>
      <path {...seam} d="M158 124 L108 178 L132 196 L158 158 V412 H302 V158 L328 196 L352 178 L302 124 L274 148 L248 116 L222 148 Z" />
      <path {...seam} d="M222 148 L248 168 L274 148" />
      <path {...seam} d="M158 412 H302 V446 H158 Z" />
      <path {...seam} d="M164 250 H136 V292 H164 M296 250 H324 V292 H296" />
      {side === "front" ? (
        <>
          <path {...seam} d="M248 168 V412" />
          <path {...stitch} d="M232 196 H248 M248 196 H264 M232 228 H248 M248 228 H264 M232 260 H248 M248 260 H264 M232 292 H248" />
        </>
      ) : (
        <>
          <path {...seam} d="M176 196 H284" />
          <path {...seam} d="M248 168 V210" />
        </>
      )}
    </g>
  );
}

function Dress({ side }: { side: "front" | "back" }) {
  return (
    <g>
      <path {...seam} d="M188 108 C188 88 272 88 272 108 L286 150 L330 470 H130 L174 150 Z" />
      <path {...seam} d="M174 150 H286" />
      <path {...stitch} d="M200 108 C210 128 250 128 260 108" />
      <path {...seam} d={side === "front" ? "M230 150 V214" : "M230 150 V280"} />
      <path {...stitch} d="M156 300 H304" />
      {side === "back" ? <path {...seam} d="M214 108 V128 M246 108 V128" /> : null}
    </g>
  );
}

function Jacket({ side }: { side: "front" | "back" }) {
  return (
    <g>
      <path {...seam} d="M152 136 L100 186 L124 204 L152 166 V416 H308 V166 L336 204 L360 186 L308 136 L278 112 L248 156 L218 112 Z" />
      <path {...seam} d="M218 112 L248 156 L278 112" />
      <path {...seam} d="M152 416 H308 V452 H152 Z" />
      {side === "front" ? (
        <>
          <path {...seam} d="M248 156 V416" />
          <path {...stitch} d="M220 196 H236 M260 196 H276 M220 236 H236 M260 236 H276 M220 276 H236 M260 276 H276" />
          <path {...seam} d="M176 250 H148 V292 H176 M284 250 H312 V292 H284" />
        </>
      ) : (
        <>
          <path {...seam} d="M176 210 H284" />
          <path {...seam} d="M248 166 V230" />
          <path {...seam} d="M230 166 V196" />
        </>
      )}
    </g>
  );
}

function Trousers({ side }: { side: "front" | "back" }) {
  return (
    <g>
      <path {...seam} d="M138 104 H302 L322 470 H246 L230 230 L214 470 H118 Z" />
      <path {...seam} d="M138 146 H302" />
      <path {...stitch} d="M156 146 V176 H284 V146" />
      <path {...seam} d="M214 230 L230 196 L246 230" />
      {side === "front" ? (
        <>
          <path {...seam} d="M230 146 V196" />
          <path {...stitch} d="M214 168 H230" />
        </>
      ) : (
        <>
          <path {...seam} d="M168 168 H292" />
          <path {...seam} d="M196 168 V210 M264 168 V210" />
        </>
      )}
    </g>
  );
}
