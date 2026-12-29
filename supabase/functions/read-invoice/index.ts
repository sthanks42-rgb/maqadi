// يقرأ صور الفاتورة عن طريق Gemini. المفتاح محفوظ في Secrets ولا يوصل للمتصفح.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "method" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const headers = {
    Authorization: req.headers.get("Authorization") ?? "",
    apikey: req.headers.get("apikey") ?? "",
    "Content-Type": "application/json",
  };
  const user = await fetch(`${url}/auth/v1/user`, { headers });
  if (!user.ok) return reply({ error: "login" }, 401);

  let body: { prompt?: unknown; images?: unknown };
  try { body = await req.json(); } catch { return reply({ error: "bad_request" }, 400); }
  const { prompt, images } = body;
  if (typeof prompt !== "string" || prompt.length > 30000 || !Array.isArray(images) ||
      images.length < 1 || images.length > 6 ||
      images.some((i) => typeof i !== "string" || i.length > 3_000_000)) {
    return reply({ error: "bad_request" }, 400);
  }

  const quota = await fetch(`${url}/rest/v1/rpc/take_ai_quota`, { method: "POST", headers, body: "{}" });
  if (!quota.ok || (await quota.json()) !== true) return reply({ error: "rate_limited" }, 429);

  const model = Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": Deno.env.get("GEMINI_API_KEY") ?? "" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }, ...images.map((data) => ({ inline_data: { mime_type: "image/jpeg", data } }))] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });
  if (!res.ok) {
    console.error(res.status, await res.text());
    return reply({ error: res.status === 429 ? "rate_limited" : "reader_failed" }, res.status === 429 ? 429 : 502);
  }
  try {
    const out = await res.json();
    const text = out.candidates[0].content.parts.map((p: { text?: string }) => p.text ?? "").join("");
    return reply(JSON.parse(text));
  } catch {
    return reply({ error: "invalid_json" }, 502);
  }
});
