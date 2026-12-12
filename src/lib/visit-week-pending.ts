// Semana da visita sem a nuvem: o que a tela mostra = o que o aparelho já
// tinha + as mudanças guardadas na fila de ações (action-queue.ts).
//
// As funções daqui são puras: recebem a resposta guardada e as ações
// pendentes e devolvem a tela como ela deve aparecer. Assim uma leitura
// antiga da cópia nunca "desfaz" o que a pessoa acabou de gravar.

import type { QueuedAction } from "@/lib/action-queue";
import type { ElderVisitEventDTO } from "@/lib/elder-program.functions";
import type { CoupleMessage, CoupleThread } from "@/lib/couple-messages.functions";

export type ProgramSection = ElderVisitEventDTO["section"];
export type ProgramLists = {
  slots: string[];
  pastoral: ElderVisitEventDTO[];
  encouragement: ElderVisitEventDTO[];
  recommendations: ElderVisitEventDTO[];
  local: ElderVisitEventDTO[];
};

export const programScope = (visitId: string) => `program:${visitId}`;
export const agendaScope = (scope: string) => `agenda:${scope}`;
export const coupleScope = (who: string) => `couple:${who}`;

export function blankProgramRow(section: ProgramSection, visitId: string, id: string, sortOrder: number): ElderVisitEventDTO {
  return {
    id, visit_id: visitId, section, source: "manual", template_event_id: null, sort_order: sortOrder,
    slot_label: null, companion: null, family_name: null, address: null, family_members: null, spiritual_info: null,
    category: null, person_name: null, contact: null, health_info: null, purpose: null, full_name: null,
    field_group: null, info: null, suggested_by: null, subject: null, sources: null,
  };
}

const CREATE_SECTION: Record<string, ProgramSection> = {
  "program.createRecommendation": "recommendations",
  "program.createLocal": "local",
  "program.createPastoral": "pastoral",
};

/** Reaplica as ações pendentes do programa dos anciãos sobre a cópia. */
export function overlayProgram(base: ProgramLists, actions: QueuedAction[]): { lists: ProgramLists; pendingIds: Set<string> } {
  const lists: ProgramLists = {
    slots: base.slots.slice(),
    pastoral: base.pastoral.slice(), encouragement: base.encouragement.slice(),
    recommendations: base.recommendations.slice(), local: base.local.slice(),
  };
  const pendingIds = new Set<string>();
  for (const a of actions) {
    const d = (a.data ?? {}) as { id?: string; visitId?: string; section?: ProgramSection; patch?: Partial<ElderVisitEventDTO>; label?: string };
    const createIn = CREATE_SECTION[a.action];
    if (createIn && d.id && d.visitId) {
      if (!lists[createIn].some((x) => x.id === d.id)) {
        const last = lists[createIn][lists[createIn].length - 1];
        lists[createIn] = [...lists[createIn], blankProgramRow(createIn, d.visitId, d.id, (last?.sort_order ?? -1) + 1)];
      }
      pendingIds.add(d.id);
    } else if (a.action === "program.update" && d.id && d.section) {
      lists[d.section] = lists[d.section].map((x) => (x.id === d.id ? { ...x, ...d.patch } : x));
      pendingIds.add(d.id);
    } else if (a.action === "program.delete" && d.id && d.section) {
      lists[d.section] = lists[d.section].filter((x) => x.id !== d.id);
      pendingIds.delete(d.id);
    } else if (a.action === "program.addSlot" && d.label) {
      if (!lists.slots.includes(d.label)) lists.slots = [...lists.slots, d.label];
    }
  }
  return { lists, pendingIds };
}

/** Recados escritos sem a nuvem aparecem na conversa; conversas apagadas somem. */
export function overlayThreads(threads: CoupleThread[], actions: QueuedAction[], author: "super" | "wife"): { threads: CoupleThread[]; pendingIds: Set<string> } {
  let out = threads.map((t) => ({ root: t.root, replies: t.replies.slice() }));
  const pendingIds = new Set<string>();
  for (const a of actions) {
    const d = (a.data ?? {}) as { id?: string; parentId?: string | null; title?: string | null; body?: string; rootId?: string };
    if ((a.action === "couple.create" || a.action === "couple.wifeCreate") && d.id && d.body) {
      const known = out.some((t) => t.root.id === d.id || t.replies.some((r) => r.id === d.id));
      const at = new Date(a.createdAt).toISOString();
      const msg: CoupleMessage = {
        id: d.id, superintendent_id: out[0]?.root.superintendent_id ?? "", parent_id: d.parentId ?? null, author,
        title: d.parentId ? null : (d.title ?? null), body: d.body,
        read_by_super: author === "super", read_by_wife: author === "wife", created_at: at, updated_at: at,
      };
      if (!known) {
        if (d.parentId) out = out.map((t) => (t.root.id === d.parentId ? { ...t, replies: [...t.replies, msg] } : t));
        else out = [{ root: msg, replies: [] }, ...out];
      }
      pendingIds.add(d.id);
    } else if (a.action === "couple.delete" && d.rootId) {
      out = out.filter((t) => t.root.id !== d.rootId);
    } else if (a.action === "couple.markRead" || a.action === "couple.wifeMarkRead") {
      const read = (m: CoupleMessage) => author === "super" ? { ...m, read_by_super: true } : { ...m, read_by_wife: true };
      out = out.map((t) => ({ root: read(t.root), replies: t.replies.map(read) }));
    }
  }
  return { threads: out, pendingIds };
}

/** Última versão da pauta guardada na fila para esta visita/código, se houver. */
export function pendingAgendaPayload(actions: QueuedAction[]): Record<string, unknown> | null {
  for (let i = actions.length - 1; i >= 0; i--) {
    const a = actions[i]!;
    if (a.action === "agenda.save" || a.action === "agenda.guestSave") {
      const p = (a.data as { payload?: Record<string, unknown> } | null)?.payload;
      if (p) return p;
    }
  }
  return null;
}

export function newActionId(): string {
  return crypto.randomUUID();
}

/** Resultado que a tela recebe quando a ação ficou guardada no aparelho. */
export function queuedOk(): { ok: boolean; error: string | null };
export function queuedOk<R extends object>(extra: R): { ok: boolean; error: string | null } & R;
export function queuedOk(extra?: object) {
  return { ok: true as boolean, error: null as string | null, ...extra };
}

/** O salvamento não pode anunciar sucesso quando o aparelho ficou sem espaço. */
export function requireActionOk<T extends { ok: boolean; error?: string | null }>(result: T): T {
  if (!result.ok) throw new Error(result.error ?? "Não foi possível guardar esta mudança.");
  return result;
}
