import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

type Card = { id: string; firstname: string; lastname: string; birth: string; area: string; status: string; appt: string; months: unknown[]; serviceYear: string };
type Entry = { name: string; cong?: string; role?: string };
type Data = { list: Entry[]; links?: Record<string, string>; date?: string };
type Summary = { count: number; elder: number; ms: number; rp: number; sub: string; total: number; list: { id: string; how: string }[]; unmatched: { entry: Entry; why: string }[] };
const ctx = createContext({});
for (const file of ['S21_Export/converter.js', 'Analisador/analyzer.js', 'Analisador/a2-reader.js']) runInContext(readFileSync(`public/ferramentas/${file}`, 'utf8'), ctx);
const A = ctx['Analisador'] as {
  a2Key: (n: string) => string;
  a2Clean: (d: unknown) => Data;
  a2Summary: (c: Card[], d: Data, area?: string) => Summary;
  rpSummary: (c: Card[], o?: unknown) => { count: number; sub: string; list: { id: string }[] };
  people: (c: Card[]) => { name: string; main: Card }[];
  reviewKey: (h: unknown) => string;
  monthlyTotals: (c: Card[], opts: unknown) => unknown;
};
const S = ctx['S21'] as { fromFields: (f: unknown, file?: string) => Card };
const R = ctx['AnalisadorA2'] as { parse: (l: string[]) => Data & { expected: number }; fromLines: (l: string[]) => { special: string; data: Data } | null };
function card(name: string, id: string, area = 'g1', appt = '', status = 'Baptized Publisher', year = '2025/2026'): Card {
  const c = S.fromFields({ '900_1_Text_SanSerif': name, '900_13_Text_C_SanSerif': year }, 'test.pdf');
  Object.assign(c, { id, area, appt, status }); return c;
}
const lines = ['CIRCUITO 17/12/2026', 'Registros de pessoa', 'Filtros ativos: Petição para Fazer Mais no Serviço … Teste', 'Impressos: 3 of 3', 'Silva, Joana Mateus', 'Teste (21168)', 'Pioneiro', 'Costa, Carlos Isaías', 'Teste (21168)', 'Ancião', 'Lima, Pedro', 'Teste (21168)', 'Servo ministerial'];
describe('PDF da Petição A-2, exclusivo do Analisador', () => {
  it('reconhece a lista filtrada, nomes com vírgula, sem designação e contagem do PDF', () => {
    const d = R.fromLines(lines); expect(d?.special).toBe('a2'); expect(d?.data.list).toHaveLength(3);
    expect(R.parse(lines)).toMatchObject({ date: '17/12/2026', expected: 3 });
    expect(R.parse(lines).list[0]).toMatchObject({ name: 'Silva, Joana Mateus', role: 'Pioneiro' });
    expect(R.parse([...lines, 'Dias, Ana', 'Teste (21168)']).list).toHaveLength(4);
  });
  it('outro documento não é interpretado como A-2', () => { expect(R.fromLines(['S-1', 'Publicadores'])).toBeNull(); expect(R.fromLines(['Registros de pessoa', 'Filtros ativos: Anciãos', ...lines.slice(4)])).toBeNull(); });
  it('lista filtrada sem nomes legíveis avisa, nunca importa vazia', () => { expect(() => R.fromLines(lines.slice(0, 4))).toThrow(/sem nomes/); });
});
describe('vínculos e resumo A-2', () => {
  it('nome com vírgula, acentos e ordem diferente liga automaticamente sem duplicar anos', () => {
    const cards = [card('Joana Mateus da Sílva', '1'), card('Joana Mateus da Sílva', '2', 'g1', '', 'Baptized Publisher', '2026/2027')];
    const r = A.a2Summary(cards, { list: [{ name: 'Silva, Joana Mateus' }] });
    expect(r.count).toBe(1); expect(r.list[0]?.how).toBe('exact'); expect(r.unmatched).toHaveLength(0);
  });
  it('nome abreviado só liga quando é único; dois candidatos permanecem sem cartão', () => {
    const d = { list: [{ name: 'Silva, J Mateus' }] };
    expect(A.a2Summary([card('Joana Mateus Silva', '1')], d).count).toBe(1);
    const r = A.a2Summary([card('Joana Mateus Silva', '1'), card('José Mateus Silva', '2')], d);
    expect(r.count).toBe(0); expect(r.unmatched[0]?.why).toMatch(/Mais de um/);
  });
  it('mesmo nome com nascimentos diferentes não é ligado por suposição', () => {
    const a = card('Pedro Lima', '1'), b = card('Pedro Lima', '2'); a.birth = '1980-01-01'; b.birth = '1990-01-01';
    expect(A.a2Summary([a, b], { list: [{ name: 'Lima, Pedro' }] }).count).toBe(0);
  });
  it('um cartão não atende a duas entradas parecidas da lista', () => {
    expect(A.a2Summary([card('Joana Mateus Silva', '1')], { list: [{ name: 'Silva, J Mateus' }, { name: 'Joana Silva' }] }).count).toBe(0);
  });
  it('4 pessoas A-2, 2 Anciãos, 1 Servo e 1 PR; funções sobrepostas não duplicam total', () => {
    const cards = [card('Carlos Costa', '1', 'g1', 'Elder'), card('José Dias', '2', 'g1', 'Elder'), card('Pedro Lima', '3', 'g1', 'MS'), card('Joana Silva', '4', 'rp', '', 'Regular Pioneer')];
    const data = { list: cards.map(c => ({ name: c.firstname + ' ' + c.lastname })) };
    const r = A.a2Summary(cards, data, 'all'); expect(r).toMatchObject({ count: 4, elder: 2, ms: 1, rp: 1, sub: '2 Anciãos; 1 Servo ministerial; 1 Pioneiro regular' });
    expect(A.a2Summary(cards, data, 'g1').count).toBe(3); expect(A.a2Summary(cards, data, 'rp').count).toBe(1);
    cards[0]!.status = 'Regular Pioneer'; expect(A.a2Summary(cards, data).count).toBe(4); expect(A.a2Summary(cards, data).rp).toBe(2);
  });
  it('designações do PDF não sobrescrevem as do S-21 nem alteram totais mensais', () => {
    const cards = [card('Pedro Lima', '1')], before = JSON.stringify(cards), opts = { from: '2026-03', to: '2026-08' }, total = JSON.stringify(A.monthlyTotals(cards, opts));
    const r = A.a2Summary(cards, { list: [{ name: 'Lima, Pedro', role: 'Pioneiro Ancião' }] });
    expect(r).toMatchObject({ elder: 0, rp: 0 }); expect(JSON.stringify(cards)).toBe(before); expect(JSON.stringify(A.monthlyTotals(cards, opts))).toBe(total);
  });
  it('escolha manual vincula, ignora automático, sobrevive ao backup e fica pendente sem o cartão', () => {
    const c = card('Pedro Lima', '1'), k = A.a2Key('Lima, P'), rk = A.reviewKey(A.people([c])[0]);
    const d = { list: [{ name: 'Lima, P' }], links: { [k]: rk } };
    expect(A.a2Summary([c], JSON.parse(JSON.stringify(d)) as Data).list[0]?.how).toBe('manual');
    expect(A.a2Summary([], d).unmatched).toHaveLength(1); d.links[k] = ''; expect(A.a2Summary([c], d).count).toBe(0);
  });
  it('duplicatas da lista são removidas e lista nova não herda nomes ausentes', () => {
    expect(A.a2Clean({ list: [{ name: 'Lima, Pedro' }, { name: 'Pedro Lima' }] }).list).toHaveLength(1);
    expect(A.a2Summary([card('Pedro Lima', '1')], { list: [{ name: 'Ana Dias' }] }).count).toBe(0);
  });
});
describe('pioneiros regulares no Geral', () => {
  it('reutiliza a pasta rp, conta pessoas uma vez e mostra Anciãos/Servos no subtítulo', () => {
    const cards = [card('Carlos Costa', '1', 'rp', 'Elder', 'Regular Pioneer'), card('Pedro Lima', '2', 'rp', 'MS', 'Regular Pioneer'), card('Joana Silva', '3', 'rp', '', 'Regular Pioneer'), card('Ana Dias', '4', 'g1')];
    expect(A.rpSummary(cards)).toMatchObject({ count: 3, sub: '1 Ancião; 1 Servo ministerial' });
    cards.push(card('Joana Silva', '5', 'rp', '', 'Regular Pioneer', '2026/2027')); expect(A.rpSummary(cards).count).toBe(3);
  });
});
