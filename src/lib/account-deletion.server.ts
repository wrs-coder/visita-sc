// Exclusão de circuito e de conta: sempre pelo servidor, depois de conferir
// o dono e a senha. As remoções deixam as marcas de exclusão que os outros
// aparelhos usam para limpar as cópias locais.
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const chunks = <T,>(list: T[], size = 100): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
};

export async function isSuperintendent(userId: string): Promise<boolean> {
  const { data } = await supabaseAdmin.from("user_roles").select("id").eq("user_id", userId).eq("role", "superintendent").limit(1);
  return !!data?.length;
}

/** Confere a senha da conta com uma entrada descartável, encerrada em seguida. */
export async function passwordMatches(userId: string, password: string): Promise<boolean> {
  const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
  const email = data.user?.email;
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!email || !url || !key) return false;
  const client = createClient(url, key, { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } });
  const { data: signed, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !signed.session) return false;
  try { await client.auth.signOut({ scope: "local" }); } catch { /* entrada descartável vence sozinha */ }
  return true;
}

export async function elderIdsOf(congIds: string[]): Promise<string[]> {
  const ids = new Set<string>();
  for (const part of chunks(congIds)) {
    const { data } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "elder").in("congregation_id", part);
    for (const r of data ?? []) ids.add(r.user_id);
  }
  return [...ids];
}

/**
 * Apaga congregações com suas visitas (e tudo o que pertence a elas) e as
 * contas dos anciãos. `keepNotes` solta as anotações pessoais do
 * superintendente antes, para não irem junto.
 */
export async function purgeCongregations(ownerId: string, congIds: string[], keepNotes: boolean): Promise<{ congregations: number; elders: number }> {
  if (!congIds.length) return { congregations: 0, elders: 0 };
  // Arquivos da pauta dos anciãos ficam fora do banco.
  try {
    const { purgeAgenda } = await import("./elder-agenda/agenda.server");
    for (const part of chunks(congIds)) {
      const { data: visits } = await supabaseAdmin.from("visits").select("id").in("congregation_id", part);
      for (const v of visits ?? []) { try { await purgeAgenda(v.id); } catch { /* a limpeza de 30 dias pega depois */ } }
    }
  } catch (e) {
    console.error("[purgeCongregations] pauta:", e);
  }
  const elders = (await elderIdsOf(congIds)).filter((id) => id !== ownerId);
  if (keepNotes) {
    for (const part of chunks(congIds)) {
      const { error } = await supabaseAdmin.from("private_notes").update({ congregation_id: null }).eq("superintendent_id", ownerId).in("congregation_id", part);
      if (error) throw new Error(error.message);
    }
  }
  let removedElders = 0;
  for (const id of elders) {
    const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
    if (!error) removedElders++;
    else console.error("[purgeCongregations] ancião:", error.message);
  }
  for (const part of chunks(congIds)) {
    const { error } = await supabaseAdmin.from("congregations").delete().eq("superintendent_id", ownerId).in("id", part);
    if (error) throw new Error(error.message);
  }
  return { congregations: congIds.length, elders: removedElders };
}

/** Tabelas que pertencem só ao superintendente (os filhos saem em cascata). */
const OWNER_TABLES = [
  "circuit_big_events", "pioneer_schools", "circuit_schedule_events", "itinerary_weeks", "couple_messages",
  "visit_packages", "letter_templates", "meeting_programs", "elder_agenda_templates",
  "program_templates", "checklist_templates", "field_meeting_templates", "meeting_talk_templates",
  "elder_program_templates", "talk_themes", "circuits",
] as const;

export async function purgeOwnerData(ownerId: string): Promise<void> {
  for (const table of OWNER_TABLES) {
    const { error } = await supabaseAdmin.from(table).delete().eq("superintendent_id", ownerId);
    if (error) throw new Error(`${table}: ${error.message}`);
  }
  await supabaseAdmin.from("account_devices").delete().eq("user_id", ownerId);
}
