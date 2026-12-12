import { describe, expect, it } from "vitest";
import { isExpiredMeeting, meetingDeadline, type MeetingProgram } from "./meeting-store";
import { mergeMeetings, nextPending } from "./meeting-sync";
import { stepSize } from "./meeting-float";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const prog = (n: number, date: string, updatedAt: string, title = "x"): MeetingProgram => {
  const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return { id: id(n), monday: d.toISOString().slice(0, 10), date, start: "19:30", title, parts: [], updatedAt };
};
const none = { dirty: [], removed: [] };
const TODAY = "2026-12-15";

describe("reunião excluída na terça-feira seguinte", () => {
  it("a semana de 14 a 20/12 vale até segunda 21 e some na terça 22", () => {
    expect(meetingDeadline("2026-12-15")).toBe("2026-12-22");
    expect(meetingDeadline("2026-12-20")).toBe("2026-12-22"); // reunião no domingo
    expect(meetingDeadline("2026-12-14")).toBe("2026-12-22"); // reunião na segunda
    expect(isExpiredMeeting({ date: "2026-12-20" }, "2026-12-21")).toBe(false);
    expect(isExpiredMeeting({ date: "2026-12-20" }, "2026-12-22")).toBe(true);
  });
  it("reunião vencida não sobe para a nuvem nem volta dela", () => {
    const old = prog(1, "2026-12-01", "2026-12-01T10:00:00.000Z");
    const r1 = mergeMeetings([], [old], none, TODAY, false);
    expect(r1.list).toEqual([]); expect(r1.upload).toEqual([]);
    const r2 = mergeMeetings([old], [], none, TODAY, true);
    expect(r2.list).toEqual([]);
  });
});

describe("junção nuvem + aparelho", () => {
  it("primeira vez: o que só existe no aparelho sobe", () => {
    const a = prog(1, "2026-12-15", "2026-12-10T10:00:00.000Z");
    const r = mergeMeetings([], [a], none, TODAY, false);
    expect(r.list).toEqual([a]); expect(r.upload).toEqual([a]);
  });
  it("primeira vez: a mesma semana importada nos dois aparelhos não duplica", () => {
    const cloud = prog(1, "2026-12-15", "2026-12-10T10:00:00.000Z", "nuvem");
    const local = prog(2, "2026-12-15", "2026-12-09T10:00:00.000Z", "aparelho");
    const r = mergeMeetings([cloud], [local], none, TODAY, false);
    expect(r.list).toEqual([cloud]); expect(r.upload).toEqual([]);
  });
  it("vale a alteração mais recente", () => {
    const cloud = prog(1, "2026-12-15", "2026-12-10T10:00:00.000Z", "nuvem");
    const newer = { ...cloud, title: "aparelho", updatedAt: "2026-12-11T10:00:00.000Z" };
    const older = { ...cloud, title: "aparelho", updatedAt: "2026-12-09T10:00:00.000Z" };
    const pend = { dirty: [cloud.id], removed: [] };
    expect(mergeMeetings([cloud], [newer], pend, TODAY, true).upload).toEqual([newer]);
    const r = mergeMeetings([cloud], [older], pend, TODAY, true);
    expect(r.list).toEqual([cloud]); expect(r.upload).toEqual([]);
  });
  it("apagada em outro aparelho some daqui (não ressuscita)", () => {
    const a = prog(1, "2026-12-15", "2026-12-10T10:00:00.000Z");
    const r = mergeMeetings([], [a], none, TODAY, true);
    expect(r.list).toEqual([]); expect(r.upload).toEqual([]);
  });
  it("apagada aqui é apagada na nuvem e não volta", () => {
    const a = prog(1, "2026-12-15", "2026-12-10T10:00:00.000Z");
    const r = mergeMeetings([a], [], { dirty: [], removed: [a.id] }, TODAY, true);
    expect(r.list).toEqual([]); expect(r.remove).toEqual([a.id]);
  });
  it("criada sem internet fica na fila e sobe depois", () => {
    const a = prog(1, "2026-12-15", "2026-12-10T10:00:00.000Z");
    const pend = nextPending(none, [], [a]);
    expect(pend.dirty).toEqual([a.id]);
    expect(mergeMeetings([], [a], pend, TODAY, true).upload).toEqual([a]);
  });
  it("a fila registra edição e exclusão", () => {
    const a = prog(1, "2026-12-15", "2026-12-10T10:00:00.000Z");
    const b = prog(2, "2026-12-22", "2026-12-10T10:00:00.000Z");
    const p = nextPending(none, [a, b], [{ ...a, title: "novo" }]);
    expect(p).toEqual({ dirty: [a.id], removed: [b.id] });
  });
});

describe("tamanho da boia (A− / A+)", () => {
  it("anda um passo por toque e para nas pontas", () => {
    expect(stepSize("m", 1)).toBe("l"); expect(stepSize("m", -1)).toBe("s");
    expect(stepSize("l", 1)).toBe("l"); expect(stepSize("s", -1)).toBe("s");
  });
});
