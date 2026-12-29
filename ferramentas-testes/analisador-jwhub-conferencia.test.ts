// Analisador: listas da extensão Visita SC · JW Hub — leitura estrita, escolha da congregação e conferência sem alterar nada sozinho.
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

type Card = { id: string; firstname: string; lastname: string; area: string; status: string; appt: string; special?: string; months: unknown[] };
type Item = { id: string; name: string; entry?: string; how?: string };
type Kind = { kind: string; label: string; hub: number; marked: number; missing: Item[]; extra: Item[]; noCard: { name: string; why: string }[]; ok: boolean };
type Group = { congregation: string; number: string | null; key: string; names: string[] };
type File = { kind: string; label: string; date: string; groups: Group[]; people: number };
const ctx = createContext({});
for (const file of ['S21_Export/converter.js', 'Analisador/analyzer.js', 'Analisador/jwhub-list.js']) runInContext(readFileSync(`public/ferramentas/${file}`, 'utf8'), ctx);
const A = ctx['Analisador'] as {
  jwhubClean: (d: unknown) => Record<string, { list: { name: string }[]; date: string }> & { cong?: string };
  jwhubCompare: (c: Card[], d: unknown) => Kind[];
  monthlyTotals: (c: Card[], o: unknown) => unknown;
};
const S = ctx['S21'] as { fromFields: (f: unknown, file?: string) => Card };
const L = ctx['AnalisadorJwhubList'] as {
  isList: (o: unknown) => boolean; parse: (o: unknown) => File; congKey: (n: string) => string;
  congOptions: (f: File[]) => { key: string; label: string }[]; suggest: (o: { key: string }[], c: string) => string; pick: (f: File, k: string) => string[];
};
function card(name: string, id: string, area = 'g1', appt = '', status = 'Baptized Publisher'): Card {
  const c = S.fromFields({ '900_1_Text_SanSerif': name, '900_13_Text_C_SanSerif': '2025/2026' }, 'test.pdf');
  Object.assign(c, { id, area, appt, status }); return c;
}
const file = (kind: string, groups: { congregation: string; number: string | null; names: string[] }[], extra: Record<string, unknown> = {}) => {
  const people = groups.reduce((n, g) => n + g.names.length, 0);
  return { format: 'visita-sc-jwhub-list', version: 1, kind, createdAt: '2026-12-29T12:00:00Z', source: { loaded: people, total: people, people }, groups, warnings: [], ...extra };
};
const two = [{ congregation: 'Mayé-Mayé 02', number: '21891', names: ['Alberto, José dos Santos', 'Costa, Carlos'] }, { congregation: 'Rio Seco', number: '20001', names: ['Lima, Pedro'] }];

describe('arquivo da extensão para o Analisador', () => {
  it('lê o formato versionado e recusa arquivo adulterado, incompleto ou de outro tipo', () => {
    const f = L.parse(file('elder', two));
    expect(f).toMatchObject({ kind: 'elder', label: 'Anciãos', date: '29/12/2026', people: 3 });
    expect(L.isList({ format: 'visita-sc-jwhub-elders' })).toBe(false);
    expect(() => L.parse(file('outro', two))).toThrow(/extensão/);
    expect(() => L.parse(file('elder', two, { source: { loaded: 2, total: 3, people: 2 } }))).toThrow(/extensão/);
    expect(() => L.parse(file('elder', two, { source: { loaded: 3, total: 3, people: 2 } }))).toThrow(/extensão/);
    expect(() => L.parse(file('elder', [{ congregation: 'X', number: null, names: ['A B'] }]))).toThrow(/extensão/);
    expect(() => L.parse(file('elder', [{ congregation: 'Teste', number: null, names: [{ name: 'A' } as unknown as string] }]))).toThrow();
    expect(() => L.parse({ ...file('elder', two), version: 2 })).toThrow(/extensão/);
  });
  it('sugere a congregação pelo número ou pelo nome (sem acento e sem zero à esquerda); na dúvida não sugere', () => {
    const opts = L.congOptions([L.parse(file('elder', two)), L.parse(file('ms', [two[1]!]))]);
    expect(opts.map(o => o.label)).toEqual(['Mayé-Mayé 02 (21891)', 'Rio Seco (20001)']);
    expect(L.suggest(opts, 'Maye Maye 2')).toBe(opts[0]!.key);
    expect(L.suggest(opts, 'Congregação (20001)')).toBe(opts[1]!.key);
    expect(L.suggest(opts, 'Outra')).toBe('');
    expect(L.suggest(opts, '')).toBe('');
    expect(L.suggest([opts[0]!], 'Qualquer')).toBe(opts[0]!.key);
  });
  it('guarda só os nomes da congregação escolhida; sem ninguém dela a lista fica vazia', () => {
    const elders = L.parse(file('elder', two)), ms = L.parse(file('ms', [two[1]!])), key = L.congOptions([elders])[0]!.key;
    expect(L.pick(elders, key)).toEqual(['Alberto, José dos Santos', 'Costa, Carlos']);
    expect(L.pick(ms, key)).toEqual([]);
  });
});

describe('conferência com o JW Hub', () => {
  const cards = [card('José dos Santos Alberto', '1', 'g1', 'Elder'), card('Carlos Costa', '2', 'g1', ''), card('Rui Melo', '3', 'g1', 'Elder'), card('Pedro Lima', '4', 'g1', 'MS'), card('Ana Costa', '5', 'rp', '', 'Regular Pioneer'), card('Ivo Dias', '6', 'g1')];
  const jw = { cong: 'Mayé-Mayé 02 (21891)', elder: { list: [{ name: 'Alberto, José dos Santos' }, { name: 'Costa, Carlos' }, { name: 'Nunes, Zé' }], date: '29/12/2026' }, ms: { list: [{ name: 'Lima, Pedro' }], date: '29/12/2026' }, rp: { list: [{ name: 'Dias, Ivo' }], date: '' } };
  it('mostra quem falta marcar, quem sobra e nome sem cartão, por tipo', () => {
    const [elder, ms, rp] = A.jwhubCompare(cards, jw);
    expect(elder).toMatchObject({ kind: 'elder', hub: 3, marked: 2, ok: false });
    expect(elder?.missing.map(i => i.id)).toEqual(['2']);
    expect(elder?.extra.map(i => i.id)).toEqual(['3']);
    expect(elder?.noCard.map(i => i.name)).toEqual(['Nunes, Zé']);
    expect(ms).toMatchObject({ hub: 1, marked: 1, ok: true });
    expect(rp?.missing.map(i => i.id)).toEqual(['6']);
    expect(rp?.extra.map(i => i.id)).toEqual(['5']);
  });
  it('tipo não importado não aparece; lista vazia significa ninguém no JW Hub', () => {
    expect(A.jwhubCompare(cards, { elder: jw.elder }).map(k => k.kind)).toEqual(['elder']);
    const [ms] = A.jwhubCompare(cards, { ms: { list: [], date: '' } });
    expect(ms).toMatchObject({ hub: 0, marked: 1 }); expect(ms?.extra.map(i => i.id)).toEqual(['4']);
    expect(A.jwhubCompare(cards, undefined)).toEqual([]);
  });
  it('pioneiro especial não é cobrado na lista de pioneiros regulares', () => {
    const sp = card('Lia Reis', '7', 'rp', '', 'Special Pioneer'); sp.special = 'sp';
    expect(A.jwhubCompare([sp], { rp: { list: [], date: '' } })[0]?.extra).toEqual([]);
  });
  it('comparar nunca altera cartões nem totais; limpar remove duplicados e dados estranhos', () => {
    const before = JSON.stringify(cards), totals = JSON.stringify(A.monthlyTotals(cards, { from: '2025-09', to: '2026-02', area: 'all' }));
    A.jwhubCompare(cards, jw);
    expect(JSON.stringify(cards)).toBe(before);
    expect(JSON.stringify(A.monthlyTotals(cards, { from: '2025-09', to: '2026-02', area: 'all' }))).toBe(totals);
    const c = A.jwhubClean({ elder: { list: [{ name: 'Costa, Carlos' }, { name: 'Carlos Costa' }, { name: '' }, null], date: 'x', email: 'a@b' }, a2: { list: [] }, outro: 1, cong: 'Teste' });
    expect(c).toEqual({ elder: { list: [{ name: 'Costa, Carlos' }], date: 'x' }, cong: 'Teste' });
    expect(A.jwhubClean(null)).toEqual({});
  });
});

describe('ligação da conferência à página, à importação e ao salvamento', () => {
  const D = 'public/ferramentas/Analisador/';
  const app = readFileSync(D + 'app.js', 'utf8'), imp = readFileSync(D + 'import.js', 'utf8'), html = readFileSync(D + 'index.html', 'utf8'), sw = readFileSync(D + 'sw.js', 'utf8'), ui = readFileSync(D + 'jwhub-list.js', 'utf8'), pauta = readFileSync(D + 'pauta-export.js', 'utf8'), pdf = readFileSync(D + 'pdf-export.js', 'utf8');
  it('o arquivo novo entra na página e no modo sem internet com a mesma versão', () => {
    const v = /jwhub-list\.js\?v=(\d+)/.exec(html)?.[1];
    expect(v).toBeTruthy(); expect(sw).toContain(`"/ferramentas/Analisador/jwhub-list.js?v=${v}"`);
    expect(html.indexOf('analyzer.js?v=')).toBeLessThan(html.indexOf('jwhub-list.js?v='));
    expect(html.indexOf('jwhub-list.js?v=')).toBeLessThan(html.indexOf('Analisador/app.js?v='));
  });
  it('a lista é reconhecida antes do leitor do Hourglass e tem conferência própria', () => {
    expect(imp.indexOf('AnalisadorJwhubList.isList(obj)')).toBeLessThan(imp.indexOf('A.fromCircuitJson(obj'));
    expect(imp).toContain('host.jwhubStage(jw');
  });
  it('marcar só acontece depois da confirmação e com cópia de recuperação', () => {
    expect(ui).not.toMatch(/state\.[a-zA-Z0-9]+\s*=[^=]/);
    for (const m of ui.matchAll(/host\.(mark|clear)\(/g)) expect(ui.slice(Math.max(0, m.index - 400), m.index)).toContain('host.askConfirm(');
    expect(app).toMatch(/mark: function \(jobs\) \{\s*protect\("marcação pelo JW Hub"\);/);
    expect(app).toContain('jwhub: A.jwhubClean(state.jwhub)');
    expect(app).toContain('state.jwhub = A.jwhubClean(d.jwhub)');
  });
  it('PDF e arquivo da Pauta não leem as listas do JW Hub', () => {
    expect(pauta).not.toMatch(/jwhub/i); expect(pdf).not.toMatch(/jwhub/i);
  });
});
