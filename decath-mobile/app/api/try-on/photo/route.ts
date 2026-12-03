import { getProduct } from "@/lib/products";
import { FITTING_ASSETS } from "@/lib/tryon/assets";
import { FASHN_URL, MAX_PHOTO_CHARS, allowRun, fashnEnabled } from "@/lib/tryon/fashn";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const auth = () => ({ Authorization: `Bearer ${process.env.FASHN_API_KEY}` });

function sameOrigin(req: Request) {
  const origin = req.headers.get("origin"), host = req.headers.get("host");
  // browsers omit Origin on same-origin GETs; Sec-Fetch-Site covers those
  if (!origin) return req.method === "GET" && req.headers.get("sec-fetch-site") === "same-origin";
  return !!host && URL.canParse(origin) && new URL(origin).host === host;
}

/** GET            -> is AI photo try-on set up?
 *  GET ?id=...    -> progress of one generation */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return reply({ available: fashnEnabled() });
  if (!fashnEnabled()) return reply({ error: "AI photo try-on is not set up." }, 503);
  if (!sameOrigin(req) || !/^[A-Za-z0-9-]{10,80}$/.test(id)) return reply({ error: "Request not allowed." }, 403);
  try {
    const response = await fetch(`${FASHN_URL}/status/${id}`, { headers: auth(), cache: "no-store", signal: AbortSignal.timeout(15000) });
    const data = await response.json();
    if (!response.ok || data.status === "failed") {
      const pose = data.error?.name === "PoseError";
      return reply({ status: "failed", error: pose ? "No clear front pose found. Face the camera and try again." : "The AI could not make this photo. Try another one." });
    }
    if (data.status !== "completed") return reply({ status: "working" });
    const image = data.output?.[0];
    if (typeof image !== "string" || !image.startsWith("data:image/")) return reply({ status: "failed", error: "The AI returned no photo." });
    return reply({ status: "done", image });
  } catch {
    return reply({ error: "The AI service could not be reached." }, 502);
  }
}

/** POST { product, photo } -> { id }. The photo is forwarded, never stored here. */
export async function POST(req: Request) {
  if (!fashnEnabled()) return reply({ error: "AI photo try-on is not set up." }, 503);
  if (!sameOrigin(req)) return reply({ error: "Request not allowed." }, 403);
  const raw = await req.text();
  if (raw.length > MAX_PHOTO_CHARS + 200) return reply({ error: "That photo is too large." }, 413);
  const body = (() => { try { return JSON.parse(raw); } catch { return null; } })();
  const id = typeof body?.product === "string" ? body.product : "";
  const entry = Object.hasOwn(FITTING_ASSETS, id) ? FITTING_ASSETS[id] : undefined;
  const product = entry && getProduct(id);
  if (!entry || !product || typeof body.photo !== "string" || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(body.photo))
    return reply({ error: "Choose a top and a photo." }, 400);
  if (!allowRun(Date.now())) return reply({ error: "Too many AI photos. Wait a few minutes." }, 429);
  try {
    const response = await fetch(`${FASHN_URL}/run`, {
      method: "POST",
      headers: { ...auth(), "Content-Type": "application/json" },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model_name: "tryon-v1.6",
        inputs: {
          model_image: body.photo,
          garment_image: product.images[entry.image],
          category: "tops",
          garment_photo_type: entry.flat ? "flat-lay" : "model",
          mode: "balanced",
          output_format: "jpeg",
          return_base64: true,
        },
      }),
    });
    const data = await response.json();
    if (!response.ok || !data.id) {
      return reply({ error: response.status === 401 ? "The FASHN API key was not accepted." : response.status === 429 ? "FASHN is busy or out of credits." : "The AI service did not accept the photo." }, 502);
    }
    return reply({ id: data.id });
  } catch {
    return reply({ error: "The AI service could not be reached." }, 502);
  }
}
