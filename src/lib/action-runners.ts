// Liga cada ação da fila do aparelho à função do servidor correspondente.
// Carregado sob demanda por action-queue.ts.
import { registerAction } from "@/lib/action-queue";
import {
  addElderVisitSlot, createElderLocalMatter, createElderPastoralVisit, createElderRecommendation,
  deleteElderProgramEvent, updateElderProgramEvent,
} from "@/lib/elder-program.functions";
import { guestDeviceKey } from "@/lib/guest-access";
import { guestSaveElderAgenda, saveElderAgenda, scPublishElderAgenda } from "@/lib/elder-agenda.functions";
import {
  createCoupleMessage, deleteCoupleThread, markCoupleMessagesReadSuper, wifeCreateCoupleMessage, wifeMarkCoupleMessagesRead,
} from "@/lib/couple-messages.functions";
import { deactivateScheduleEvent } from "@/lib/schedule-cleanup.functions";

import { setTemplateRequestedFields, setVisitFeatureOverrides, setVisitFeatureSettings } from "@/lib/visit-features.functions";

type In<F> = F extends (opts: { data: infer D }) => unknown ? D : never;

registerAction<In<typeof updateElderProgramEvent>>("program.update", (data) => updateElderProgramEvent({ data }));
registerAction<In<typeof createElderRecommendation>>("program.createRecommendation", (data) => createElderRecommendation({ data }));
registerAction<In<typeof createElderLocalMatter>>("program.createLocal", (data) => createElderLocalMatter({ data }));
registerAction<In<typeof createElderPastoralVisit>>("program.createPastoral", (data) => createElderPastoralVisit({ data }));
registerAction<In<typeof deleteElderProgramEvent>>("program.delete", (data) => deleteElderProgramEvent({ data }));
registerAction<In<typeof addElderVisitSlot>>("program.addSlot", (data) => addElderVisitSlot({ data }));

registerAction<In<typeof saveElderAgenda>>("agenda.save", (data) => saveElderAgenda({ data }));
registerAction<In<typeof scPublishElderAgenda>>("agenda.publish", (data) => scPublishElderAgenda({ data }));
// A chave do aparelho entra na hora do envio: gravações guardadas antes da identificação também sobem.
registerAction<{ inviteCode: string; payload: Record<string, unknown>; authorSecret?: string }>("agenda.guestSave", (data) => { const deviceKey = guestDeviceKey(data.inviteCode); return guestSaveElderAgenda({ data: { ...data, ...(deviceKey ? { deviceKey } : {}) } }); });

registerAction<In<typeof createCoupleMessage>>("couple.create", (data) => createCoupleMessage({ data }));
registerAction<void>("couple.markRead", () => markCoupleMessagesReadSuper());
registerAction<In<typeof deleteCoupleThread>>("couple.delete", (data) => deleteCoupleThread({ data }));
registerAction<In<typeof wifeCreateCoupleMessage>>("couple.wifeCreate", (data) => wifeCreateCoupleMessage({ data }));
registerAction<In<typeof wifeMarkCoupleMessagesRead>>("couple.wifeMarkRead", (data) => wifeMarkCoupleMessagesRead({ data }));

registerAction<In<typeof deactivateScheduleEvent>>("schedule.deactivate", (data) => deactivateScheduleEvent({ data }));

registerAction<In<typeof setVisitFeatureSettings>>("features.set", (data) => setVisitFeatureSettings({ data }));
registerAction<In<typeof setVisitFeatureOverrides>>("features.visit", (data) => setVisitFeatureOverrides({ data }));
registerAction<In<typeof setTemplateRequestedFields>>("features.requested", (data) => setTemplateRequestedFields({ data }));

// Escola do Serviço de Pioneiro: gravações próprias sem alterar as dos demais eventos.
import { writeSchoolRows, patchSchoolRow, deleteSchoolRow, reorderSchoolParticipants } from "@/lib/pioneer-school/write.functions";
import type { SchoolWriteInput, SchoolPatchInput, SchoolKind, SchoolReorderInput } from "@/lib/pioneer-school/write-schema";
import { schoolRequest } from "@/lib/pioneer-school/request";
import { mirrorSchoolResult } from "@/lib/pioneer-school/write-mirror";
export function registerSchoolActions(register: typeof registerAction) {
register<SchoolReorderInput>("school.reorder", async (data) => { const r=await schoolRequest(()=>reorderSchoolParticipants({data})); if(r.ok && "rows" in r) await mirrorSchoolResult("participants",r.rows); return r; });
register<SchoolWriteInput>("school.insert", async (data) => { const r = await schoolRequest(()=>writeSchoolRows({ data })); if (r.ok && "rows" in r) await mirrorSchoolResult(data.kind, r.rows); return r; });
register<SchoolPatchInput>("school.patch", async (data) => { const r = await schoolRequest(()=>patchSchoolRow({ data })); if (r.ok && "rows" in r) await mirrorSchoolResult(data.kind, r.rows); return r; });
register<{ kind: SchoolKind; id: string }>("school.delete", async (data) => { const r = await schoolRequest(()=>deleteSchoolRow({ data })); if (r.ok) await mirrorSchoolResult(data.kind, [], data.id); return r; });
}
