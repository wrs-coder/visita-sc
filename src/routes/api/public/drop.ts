// Ponte Rápida (Analisador → Visita SC/Analisador no celular). Público porque o Analisador não
// tem login: o pacote chega já criptografado, fica no máximo 10 min, é apagado na primeira
// leitura, e há limite de envios e de códigos errados por IP. Nunca devolve outros dados.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { corsHeaders, isAllowedOrigin } from "@/lib/cors";
import { MAX_DROP_CHARS } from "@/lib/transfer-drop";

const b64 = /^[A-Za-z0-9+/]+={0,2}$/;
const Body = z.object({
  lookup: z.string().regex(/^[0-9a-f]{64}$/),
  kind: z.enum(["visitasc", "analise"]),
  salt: z.string().min(16).max(64).regex(b64),
  iv: z.string().min(12).max(32).regex(b64),
  data: z.string().min(16).max(MAX_DROP_CHARS).regex(b64),
});

function headers(request: Request): Record<string, string> {
  const o = request.headers.get("origin");
  return { "cache-control": "no-store", ...(isAllowedOrigin(o) ? corsHeaders(o) : {}) };
}
const json = (request: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers(request), "content-type": "application/json" } });

async function ipHash(request: Request): Promise<string> {
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("drop-ip|" + ip)));
  return Array.from(h.subarray(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}
const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

export const Route = createFileRoute("/api/public/drop")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => new Response(null, { status: 204, headers: headers(request) }),
      POST: async ({ request }) => {
        const len = Number(request.headers.get("content-length") || 0);
        if (len > MAX_DROP_CHARS + 2000) return json(request, { error: "grande" }, 413);
        let body: z.infer<typeof Body>;
        try { body = Body.parse(await request.json()); } catch { return json(request, { error: "inválido" }, 400); }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const ip = await ipHash(request);
        await supabaseAdmin.from("transfer_drops").delete().lt("expires_at", new Date().toISOString());
        const { count } = await supabaseAdmin.from("transfer_drops").select("id", { count: "exact", head: true }).eq("ip_hash", ip).gt("created_at", ago(60));
        if ((count ?? 0) >= 20) return json(request, { error: "limite" }, 429);
        const { error } = await supabaseAdmin.from("transfer_drops").insert({ ...body, ip_hash: ip });
        if (error) return json(request, { error: error.code === "23505" ? "repetido" : "falha" }, error.code === "23505" ? 409 : 500);
        return json(request, { ok: true, expiresInMin: 10 }, 201);
      },
      GET: async ({ request }) => {
        const l = new URL(request.url).searchParams.get("l") || "";
        if (!/^[0-9a-f]{64}$/.test(l)) return json(request, { error: "inválido" }, 400);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const ip = await ipHash(request);
        const { count } = await supabaseAdmin.from("transfer_drop_misses").select("id", { count: "exact", head: true }).eq("ip_hash", ip).gt("at", ago(10));
        if ((count ?? 0) >= 5) return json(request, { error: "tentativas" }, 429);
        const { data } = await supabaseAdmin.from("transfer_drops").delete().eq("lookup", l).gt("expires_at", new Date().toISOString()).select("kind, salt, iv, data").maybeSingle();
        if (!data) {
          await supabaseAdmin.from("transfer_drop_misses").insert({ ip_hash: ip });
          await supabaseAdmin.from("transfer_drop_misses").delete().lt("at", ago(60));
          return json(request, { error: "não encontrado" }, 404);
        }
        return json(request, data);
      },
    },
  },
});
