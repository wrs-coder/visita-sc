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
import { listElderProgramForVisit } from "@/lib/elder-program.functions";
import { getVisitTemplateExtras } from "@/lib/visit-template-extras.functions";
import { getVisitWeekendThemes } from "@/lib/meeting-talk-templates.functions";
import { getElderAgenda } from "@/lib/elder-agenda.functions";
import { getSuperVisitSummary } from "@/lib/visit-summary.functions";
import { listCoupleMessages } from "@/lib/couple-messages.functions";
import { saveSnapshot } from "@/lib/snapshot-cache";
import { writeAgendaCache } from "@/lib/elder-agenda/agenda-cache";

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


  for (const v of visits) {
    await attempt(() => readFnWithMirror(`elder-program:${v.id}`, () => listElderProgramForVisit({ data: { visitId: v.id } })));
    await attempt(() => readFnWithMirror(`visit-template-extras:${v.id}`, () => getVisitTemplateExtras({ data: { visitId: v.id } })));
    await attempt(() => getVisitWeekendThemes({ data: { visitId: v.id } }));
    await attempt(async () => {
      const r = await getElderAgenda({ data: { visitId: v.id } });
      if (r.ok) writeAgendaCache(`visit.${v.id}`, r);
    });
    await attempt(async () => {
      const r = await getSuperVisitSummary({ data: { congregationId: v.congregation_id } });
      if (r.ok) saveSnapshot("resumo", v.congregation_id, r);
    });
  }
  if (role === "superintendent") {
    await attempt(() => readFnWithMirror("couple-messages:super", () => listCoupleMessages()));
  }
  return failed;
}
