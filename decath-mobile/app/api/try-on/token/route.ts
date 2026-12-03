import { createDecartClient } from "@decartai/sdk";
import { AI_MODEL, AI_SESSION_SECONDS, aiEnabled, allowMint } from "@/lib/tryon/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function GET() {
  return Response.json({ available: aiEnabled() }, { headers });
}

/** Mints a short-lived, single-model browser token. The permanent key never leaves the server. */
export async function POST(req: Request) {
  if (!aiEnabled()) return Response.json({ error: "AI live try-on is not set up." }, { status: 503, headers });
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host || !URL.canParse(origin) || new URL(origin).host !== host)
    return Response.json({ error: "Request not allowed." }, { status: 403, headers });
  if (!allowMint(Date.now()))
    return Response.json({ error: "Too many try-on sessions. Wait a few minutes." }, { status: 429, headers });
  try {
    const client = createDecartClient({ apiKey: process.env.DECART_API_KEY! });
    const token = await client.tokens.create({
      expiresIn: 60,
      allowedModels: [AI_MODEL],
      allowedOrigins: [origin],
      constraints: { realtime: { maxSessionDuration: AI_SESSION_SECONDS } },
    });
    return Response.json({ apiKey: token.apiKey }, { headers });
  } catch {
    return Response.json({ error: "The AI service did not accept the request. Check the API key and credits." }, { status: 502, headers });
  }
}
