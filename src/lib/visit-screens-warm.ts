// Cópia das telas da semana da visita, baixada junto com as tabelas.
//
// Programa dos anciãos, resumo da semana, temas do fim de semana, recados e
// pauta montam a tela a partir de uma resposta do servidor que só era
// guardada quando a tela era aberta. Uma tela nunca aberta neste aparelho
// ficava vazia sem a nuvem. Aqui essas respostas são pedidas e guardadas
// para a visita em andamento e para a próxima, com as mesmas chaves que as
// telas leem.

import { readFnWithMirror } from "@/lib/local-first";
import { getRows } from "@/lib/local-db";

export type WarmVisit = { id: string; congregation_id: string; start_date: string; end_date: string; is_active?: boolean | null };

/** Visita em andamento e a próxima a começar (no máximo `max`). */
export function pickWarmVisits(visits: WarmVisit[], today: string, max = 2): WarmVisit[] {
  const live = visits.filter((v) => v.is_active !== false && v.id && v.start_date && v.end_date);
  const current = live
    .filter((v) => v.start_date <= today && v.end_date >= today)
    .sort((a, b) => b.start_date.localeCompare(a.start_date));
  const next = live.filter((v) => v.start_date > today).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const out: WarmVisit[] = [];
  for (const v of [...current, ...next]) {
    if (out.length >= max) break;
    if (!out.some((x) => x.id === v.id)) out.push(v);
  }
  return out;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Baixa e guarda as respostas das telas. Devolve quantas falharam; nunca lança. */
export async function warmVisitScreens(role: "superintendent" | "elder" | null): Promise<number> {
  if (typeof window === "undefined" || !role) return 0;
  let failed = 0;
  const attempt = async (job: () => Promise<unknown>) => {
    try { await job(); } catch { failed++; }
  };
  let visits: WarmVisit[] = [];
  try { visits = pickWarmVisits(await getRows<WarmVisit & Record<string, unknown>>("visits"), todayIso()); } catch { return 1; }

  const [program, extras, themes, agenda, summary, couple, snapshots, agendaCache] = await Promise.all([
    import("@/lib/elder-program.functions"),
    import("@/lib/visit-template-extras.functions"),
    import("@/lib/meeting-talk-templates.functions"),
    import("@/lib/elder-agenda.functions"),
    import("@/lib/visit-summary.functions"),
    import("@/lib/couple-messages.functions"),
    import("@/lib/snapshot-cache"),
    import("@/lib/elder-agenda/agenda-cache"),
  ]);

  for (const v of visits) {
    await attempt(() => readFnWithMirror(`elder-program:${v.id}`, () => program.listElderProgramForVisit({ data: { visitId: v.id } })));
    await attempt(() => readFnWithMirror(`visit-template-extras:${v.id}`, () => extras.getVisitTemplateExtras({ data: { visitId: v.id } })));
    await attempt(() => themes.getVisitWeekendThemes({ data: { visitId: v.id } }));
    await attempt(async () => {
      const r = await agenda.getElderAgenda({ data: { visitId: v.id } });
      if (r.ok) agendaCache.writeAgendaCache(`visit.${v.id}`, r);
    });
    await attempt(async () => {
      const r = await summary.getSuperVisitSummary({ data: { congregationId: v.congregation_id } });
      if (r.ok) snapshots.saveSnapshot("resumo", v.congregation_id, r);
    });
  }
  if (role === "superintendent") {
    await attempt(() => readFnWithMirror("couple-messages:super", () => couple.listCoupleMessages()));
  }
  return failed;
}
