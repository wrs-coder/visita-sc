import { describe, expect, it } from "vitest";
import { emptyClock, next, prev, select, toggle, usedOf, resetCurrent } from "./topic-clock";
const ids = ["a", "b", "c"];
describe("tempo por tópico", () => {
  it("trocar de tópico não inicia a contagem", () => {
    const c = next(emptyClock(), ids, 0);
    expect(c.index).toBe(1); expect(c.running).toBe(false);
  });
  it("trocar de tópico não pausa a contagem", () => {
    let c = toggle(emptyClock(), ids, 0);
    c = next(c, ids, 10_000);
    expect(c.running).toBe(true); expect(c.index).toBe(1);
    expect(usedOf(c, ids, 0, 10_000)).toBe(10);
    expect(usedOf(c, ids, 1, 15_000)).toBe(5);
  });
  it("voltar retoma o tempo do tópico", () => {
    let c = toggle(emptyClock(), ids, 0);
    c = toggle(c, ids, 3_000); c = next(c, ids, 4_000); c = prev(c, ids, 5_000);
    expect(c.index).toBe(0); expect(usedOf(c, ids, 0, 9_000)).toBe(3);
  });
  it("não passa dos limites", () => {
    expect(prev(emptyClock(), ids, 0).index).toBe(0);
    expect(select(emptyClock(), ids, 9, 0).index).toBe(2);
  });
  it("zerar só o tópico atual", () => {
    let c = toggle(emptyClock(), ids, 0); c = next(c, ids, 2_000); c = resetCurrent(c, ids, 4_000);
    expect(usedOf(c, ids, 0, 4_000)).toBe(2); expect(usedOf(c, ids, 1, 4_000)).toBe(0);
  });
});

import { advanceIfCurrent, meetingTotals, normalizeClock, resetAll, setCounted, startWithOffset } from "./topic-clock";
import { buildSnap, followFromSnap, parseClockSnap } from "./topic-clock-sync";
import { normalizePrefs, DEFAULT_CLOCK_PREFS } from "./topic-clock-prefs";

const plans = [{ id: "a", minutes: 15 }, { id: "b", minutes: 5 }, { id: "c", minutes: 2 }];
const MIN = 60_000;
describe("tempo total da reunião", () => {
  it("o primeiro play marca o início e não muda ao pausar e retomar", () => {
    let c = toggle(emptyClock(), ids, 1000);
    expect(c.meetingStartedAt).toBe(1000);
    c = toggle(c, ids, 5000); c = toggle(c, ids, 9000);
    expect(c.meetingStartedAt).toBe(1000);
  });
  it("soma só os tópicos marcados", () => {
    const c = setCounted(emptyClock(), "c", false);
    expect(meetingTotals(c, plans, 0).plannedSec).toBe(20 * 60);
    expect(meetingTotals(setCounted(c, "c", true), plans, 0).plannedSec).toBe(22 * 60);
  });
  it("mostra atraso quando o tópico passa do tempo", () => {
    let c = toggle(emptyClock(), ids, 0);
    c = next(c, ids, 16 * MIN); // 1 min além dos 15
    const t = meetingTotals(c, plans, 18 * MIN); // 2 min no segundo tópico
    expect(t.elapsedSec).toBe(18 * 60);
    expect(t.delaySec).toBe(60);
    expect(t.endAt).toBe(18 * MIN + (22 - 17) * MIN);
  });
  it("mostra adiantamento quando o tópico termina antes", () => {
    let c = toggle(emptyClock(), ids, 0);
    c = next(c, ids, 12 * MIN);
    expect(meetingTotals(c, plans, 12 * MIN).delaySec).toBe(-3 * 60);
  });
  it("tempo em tópico desmarcado aparece como atraso", () => {
    let c = setCounted(emptyClock(), "a", false);
    c = toggle(c, ids, 0); c = next(c, ids, 4 * MIN);
    expect(meetingTotals(c, plans, 4 * MIN).delaySec).toBe(4 * 60);
  });
  it("pausa continua contando o horário real", () => {
    let c = toggle(emptyClock(), ids, 0); c = toggle(c, ids, 2 * MIN);
    const t = meetingTotals(c, plans, 5 * MIN);
    expect(t.elapsedSec).toBe(5 * 60); expect(t.delaySec).toBe(3 * 60);
  });
  it("zerar a reunião limpa o início e mantém a escolha dos tópicos", () => {
    let c = setCounted(toggle(emptyClock(), ids, 0), "b", false);
    c = resetAll(c);
    expect(c.meetingStartedAt).toBeNull(); expect(c.off).toEqual(["b"]);
    expect(meetingTotals(c, plans, 9 * MIN).started).toBe(false);
  });
  it("descontar o tempo já passado ao iniciar", () => {
    const c = startWithOffset(emptyClock(), ids, 100_000, 60);
    expect(c.meetingStartedAt).toBe(40_000); expect(usedOf(c, ids, 0, 100_000)).toBe(60);
  });
  it("marcar tratado avança só quando é o tópico atual", () => {
    const c = toggle(emptyClock(), ids, 0);
    expect(advanceIfCurrent(c, ids, 1000, "b").index).toBe(0);
    expect(advanceIfCurrent(c, ids, 1000, "a").index).toBe(1);
    expect(advanceIfCurrent(select(c, ids, 2, 0), ids, 1000, "c").index).toBe(2);
  });
  it("lê o relógio guardado por versões anteriores", () => {
    const c = normalizeClock({ index: 1, running: true, startedAt: 500, usedSec: { a: 30 } });
    expect(c).toEqual({ index: 1, running: true, startedAt: 500, usedSec: { a: 30 }, meetingStartedAt: null, off: [] });
    expect(normalizeClock("lixo")).toEqual(emptyClock());
    expect(meetingTotals(c, plans, 10_500).elapsedSec).toBe(40);
  });
});

describe("relógio enviado aos anciãos", () => {
  it("o ancião reconstrói os mesmos tempos com outro relógio de aparelho", () => {
    let c = toggle(emptyClock(), ids, 0); c = next(c, ids, 16 * MIN);
    const snap = parseClockSnap(JSON.parse(JSON.stringify(buildSnap(c, plans, 18 * MIN))));
    expect(snap).not.toBeNull();
    const far = 9_000_000_000; // relógio do ancião bem diferente
    const f = followFromSnap(snap!, far);
    expect(f.currentId).toBe("b");
    const clock = { ...f.clock, index: 1 };
    expect(usedOf(clock, ids, 1, far + 30_000)).toBe(150);
    const t = meetingTotals(clock, plans, far + 30_000);
    expect(t.elapsedSec).toBe(18 * 60 + 30); expect(t.delaySec).toBe(60);
  });
  it("descarta retratos fora do formato", () => {
    const ok = buildSnap(toggle(emptyClock(), ids, 0), plans, 1000);
    expect(parseClockSnap(ok)).not.toBeNull();
    expect(parseClockSnap(null)).toBeNull();
    expect(parseClockSnap({ ...ok, v: 2 })).toBeNull();
    expect(parseClockSnap({ ...ok, used: { a: -1 } })).toBeNull();
    expect(parseClockSnap({ ...ok, used: { a: "x" } })).toBeNull();
    expect(parseClockSnap({ ...ok, cur: "x".repeat(200) })).toBeNull();
    expect(parseClockSnap({ ...ok, meet: 1e15 })).toBeNull();
    expect(parseClockSnap({ ...ok, off: [1] })).toBeNull();
    expect(parseClockSnap({ ...ok, plan: Object.fromEntries(Array.from({ length: 61 }, (_, i) => [`t${i}`, 1])) })).toBeNull();
  });
  it("o retrato não leva textos da pauta", () => {
    expect(Object.keys(buildSnap(emptyClock(), plans, 0)).sort()).toEqual(["cur", "meet", "off", "plan", "run", "used", "v"]);
  });
});

describe("preferências do relógio", () => {
  it("usa o padrão quando o valor guardado é inválido", () => {
    expect(normalizePrefs(null)).toEqual(DEFAULT_CLOCK_PREFS);
    const p = normalizePrefs({ pos: "float", scale: 99, theme: "nada", sound: "sim", mode: "up" });
    expect(p.pos).toBe("float"); expect(p.scale).toBe(1.5); expect(p.theme).toBe("auto"); expect(p.sound).toBe(false); expect(p.mode).toBe("up");
  });
});
