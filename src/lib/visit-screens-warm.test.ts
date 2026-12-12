import { describe, expect, it } from "vitest";
import { pickWarmVisits, type WarmVisit } from "./visit-screens-warm";

const v = (id: string, start: string, end: string, active = true): WarmVisit => ({ id, congregation_id: `c-${id}`, start_date: start, end_date: end, is_active: active });

describe("visitas cujas telas são guardadas no aparelho", () => {
  const list = [v("old", "2026-11-24", "2026-11-29"), v("now", "2026-12-08", "2026-12-13"), v("next", "2026-12-15", "2026-12-20"), v("later", "2026-12-22", "2026-12-27")];

  it("guarda a visita em andamento e a próxima", () => {
    expect(pickWarmVisits(list, "2026-12-12").map((x) => x.id)).toEqual(["now", "next"]);
  });

  it("entre visitas, guarda as duas próximas", () => {
    expect(pickWarmVisits(list, "2026-12-14").map((x) => x.id)).toEqual(["next", "later"]);
  });

  it("ignora visita já terminada e visita desativada", () => {
    expect(pickWarmVisits([v("old", "2026-11-24", "2026-11-29"), v("off", "2026-12-08", "2026-12-13", false)], "2026-12-12")).toEqual([]);
  });
});
