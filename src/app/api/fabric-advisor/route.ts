import { NextResponse } from "next/server";
import { adviseFabric, type AdvisorMessage, type AdvisorPreferences } from "@/lib/fabric-advisor";
import { requireSession } from "@/lib/session";
import { allowAdvisorModel } from "@/lib/usage";

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as {
    messages?: AdvisorMessage[];
    image?: string | null;
    preferences?: AdvisorPreferences;
  } | null;
  const messages = Array.isArray(body?.messages)
    ? body.messages
      .filter((message) => message && (message.role === "user" || message.role === "assistant") && typeof message.content === "string")
      .slice(-12)
      .map((message) => ({ role: message.role, content: message.content.trim().slice(0, 2000) }))
    : [];
  if (!messages.some((message) => message.role === "user" && message.content.length >= 3) && !body?.image) {
    return NextResponse.json({ error: "Describe the garment, or add a reference photo." }, { status: 400 });
  }
  if (typeof body?.image === "string" && body.image.length > 2_200_000) {
    return NextResponse.json({ error: "Photo is too large. Use a smaller JPG, PNG, or WebP." }, { status: 400 });
  }
  try {
    const result = await adviseFabric({
      messages: messages.length ? messages : [{ role: "user", content: "Recommend fabric for the garment in this photo." }],
      image: typeof body?.image === "string" ? body.image : null,
      preferences: body?.preferences,
      allowModel: await allowAdvisorModel(session.id),
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The advisor could not read that request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
