// Analisador: listas da extensão Visita SC · JW Hub — leitura estrita, escolha da congregação e conferência sem alterar nada sozinho.
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

type Card = { id: string; firstname: string; lastname: string; area: string; status: string; appt: string; special?: string; months: unknown[] };
type Item = { id: string; name: string; entry?: string; how?: string };
type Diff = Item & { text: string; fix?: { kind: string; on: boolean } };
type Kind = { kind: string; label: string; hub: number; marked: number; missing: Item[]; extra: Item[]; roleDiffs: Diff[]; noCard: { name: string; why: string; roles: string }[]; ok: boolean };
type Who = { name: string; roles?: string[] };
type Group = { congregation: string; number: string | null; key: string; people: Who[] };
type File = { kind: string; label: string; date: string; groups: Group[]; people: number; filters: string[] };
const ctx = createContext({});
for (const file of ['S21_Export/converter.js', 'Analisador/analyzer.js', 'Analisador/jwhub-list.js']) runInContext(readFileSync(`public/ferramentas/${file}`, 'utf8'), ctx);
const A = ctx['Analisador'] as {
  jwhubClean: (d: unknown) => Record<string, { list: { name: string }[]; date: string }> & { cong?: string };
  jwhubCompare: (c: Card[], d: unknown) => Kind[];
  jwhubPreview: (c: Card[], kind: string, list: Who[]) => { linked: number; noCard: number; diffs: { name: string; text: string }[] };
  newRpInPeriod: (c: Card[], d: unknown, o: { from: string; to: string }) => { has: boolean; count: number; list: { id: string; name: string; detail: string; noCard?: boolean }[] };
  a2Summary: (c: Card[], d: unknown, area?: string) => { count: number; elder: number; list: { id: string; detail: string; diffs: { text: string; fix?: { kind: string; on: boolean } }[] }[]; unmatched: unknown[] };
  a2Clean: (d: unknown) => { list: (Who & { role: string })[] };
  monthlyTotals: (c: Card[], o: unknown) => unknown;
};
const S = ctx['S21'] as { fromFields: (f: unknown, file?: string) => Card };
const L = ctx['AnalisadorJwhubList'] as {
  isList: (o: unknown) => boolean; parse: (o: unknown) => File; parseAny: (o: unknown) => File[]; congKey: (n: string) => string;
  congOptions: (f: File[]) => { key: string; label: string }[]; suggest: (o: { key: string }[], c: string) => string; pick: (f: File, k: string) => Who[];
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
    expect(L.pick(elders, key)).toEqual([{ name: 'Alberto, José dos Santos' }, { name: 'Costa, Carlos' }]);
    expect(L.pick(ms, key)).toEqual([]);
  });
});

describe('conferência com o JW Hub', () => {
  const cards = [card('José dos Santos Alberto', '1', 'g1', 'Elder'), card('Carlos Costa', '2', 'g1', ''), card('Rui Melo', '3', 'g1', 'Elder'), card('Pedro Lima', '4', 'g1', 'MS'), card('Ana Costa', '5', 'rp', '', 'Regular Pioneer'), card('Ivo Dias', '6', 'g1')];
  const jw = { cong: 'Mayé-Mayé 02 (21891)', elder: { list: [{ name: 'Alberto, José dos Santos' }, { name: 'Costa, Carlos' }, { name: 'Nunes, Zé' }], date: '29/12/2026' }, ms: { list: [{ name: 'Lima, Pedro' }], date: '29/12/2026' }, rp: { list: [{ name: 'Dias, Ivo' }], date: '' } };
  it('mostra quem falta marcar, quem sobra e nome sem cartão, por tipo', () => {
    const [elder, ms, rp] = A.jwhubCompare(cards, jw);
    expect(elder).toMatchObject({ kind: 'elder', hub: 3, marked: 2, ok: false, roleDiffs: [] });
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

describe('designações vindas do JW Hub (arquivo versão 2)', () => {
  const v2 = (kind: string, people: { name: string; roles: string[] | null }[]) => ({ format: 'visita-sc-jwhub-list', version: 2, kind, createdAt: '2026-12-29T12:00:00Z', source: { loaded: people.length, total: people.length, people: people.length }, groups: [{ congregation: 'Teste', number: '12345', people }], warnings: [], filters: ['Petição (A-2)', 'Teste'] });
  const cards = [card('Carlos Costa', '1', 'g1', ''), card('José Amadeu', '2', 'rp', 'Elder', 'Regular Pioneer'), card('Pedro Lima', '3', 'g1', 'MS'), card('Ana Dias', '4', 'g1', '')];
  it('lê nomes com designações, aceita null e recusa designação inventada', () => {
    const f = L.parse(v2('a2', [{ name: 'Costa, Carlos', roles: ['rp', 'elder'] }, { name: 'Dias, Ana', roles: null }]));
    expect(f.filters).toEqual(['Petição (A-2)', 'Teste']);
    expect(L.pick(f, f.groups[0]!.key)).toEqual([{ name: 'Costa, Carlos', roles: ['elder', 'rp'] }, { name: 'Dias, Ana' }]);
    expect(() => L.parse(v2('a2', [{ name: 'Costa, Carlos', roles: ['admin'] }]))).toThrow(/extensão/);
    expect(() => L.parse({ ...v2('a2', [{ name: 'Costa, Carlos', roles: [] }]), version: 3 })).toThrow(/extensão/);
  });
  it('Petição A-2: diferença vira alerta com correção oferecida, sem mudar contagens nem cartões', () => {
    const list = [{ name: 'Costa, Carlos', roles: ['elder'] }, { name: 'Amadeu, José', roles: ['elder', 'rp'] }, { name: 'Lima, Pedro', roles: [] }, { name: 'Dias, Ana', roles: ['rp'] }, { name: 'Nunes, Zé', roles: ['ms'] }];
    const before = JSON.stringify(cards), sum = A.a2Summary(cards, { list }, 'all'), by = (id: string) => sum.list.find(i => i.id === id)!;
    expect(sum.count).toBe(4); expect(sum.unmatched).toHaveLength(1);
    expect(by('1').diffs).toEqual([{ text: 'JW Hub: Ancião · cartão: sem designação', fix: { kind: 'elder', on: true } }]);
    expect(by('2').diffs).toEqual([]);
    expect(by('3').diffs).toEqual([{ text: 'JW Hub: sem designação · cartão: Servo ministerial', fix: { kind: 'ms', on: false } }]);
    expect(by('4').diffs.map(d => d.text)).toEqual(['JW Hub: pioneiro regular · cartão: não está como pioneiro regular']);
    expect(JSON.stringify(cards)).toBe(before);
    expect(A.a2Summary(cards, { list: list.map(e => ({ name: e.name })) }, 'all').list.every(i => i.diffs.length === 0)).toBe(true);
    expect(A.a2Clean({ list: [{ name: 'Costa, Carlos' }] }).list[0]).toEqual({ name: 'Costa, Carlos', cong: '', role: '' });
  });
  it('lista de pioneiros regulares alerta ancião/servo diferente; lista de anciãos alerta pioneiro diferente', () => {
    const [rp] = A.jwhubCompare(cards, { rp: { list: [{ name: 'Amadeu, José', roles: ['rp'] }], date: '' } });
    expect(rp?.missing).toEqual([]);
    expect(rp?.roleDiffs.map(d => [d.id, d.text, d.fix])).toEqual([['2', 'JW Hub: sem designação · cartão: Ancião', { kind: 'elder', on: false }]]);
    expect(rp?.ok).toBe(false);
    const [elder] = A.jwhubCompare(cards, { elder: { list: [{ name: 'Amadeu, José', roles: ['elder'] }], date: '' } });
    expect(elder?.roleDiffs.map(d => d.text)).toEqual(['Cartão: pioneiro regular · JW Hub: não é pioneiro regular']);
    expect(A.jwhubCompare(cards, { elder: { list: [{ name: 'Amadeu, José' }], date: '' } })[0]?.ok).toBe(true);
  });
  it('a prévia da importação liga a cartões existentes e nunca cria cartão', () => {
    const before = cards.length, pv = A.jwhubPreview(cards, 'a2', [{ name: 'Costa, Carlos', roles: ['elder'] }, { name: 'Nunes, Zé', roles: [] }]);
    expect(pv).toEqual({ linked: 1, noCard: 1, diffs: [{ name: 'Carlos Costa', text: 'JW Hub: Ancião · cartão: sem designação' }] });
    expect(A.jwhubPreview(cards, 'elder', [{ name: 'Costa, Carlos' }]).diffs).toEqual([{ name: 'Carlos Costa', text: 'cartão não está marcado como ancião' }]);
    expect(cards.length).toBe(before);
    const ui = readFileSync('public/ferramentas/Analisador/jwhub-list.js', 'utf8'), app = readFileSync('public/ferramentas/Analisador/app.js', 'utf8');
    expect(ui).not.toMatch(/placeCard|cards\.push/);
    const host = app.slice(app.indexOf('var jwHost = {'), app.indexOf('var Jwhub = window.AnalisadorJwhub'));
    expect(host).not.toMatch(/placeCard|cards\.push|uid\(/);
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
    expect(imp.indexOf('AnalisadorJwhubList.isAny(obj)')).toBeLessThan(imp.indexOf('A.fromCircuitJson(obj'));
    expect(imp.indexOf('obj.app === "visitasc-analisador"')).toBeLessThan(imp.indexOf('A.fromCircuitJson(obj'));
    expect(imp).toContain('host.jwhubStage(jw');
    expect(imp).toContain('host.queueJwhub(jw)');
    expect(imp).toContain('host.openBackup(backup');
  });
  it('aceita pacote único com 4 listas e conta novos pioneiros regulares no período selecionado', () => {
    const mk = (kind: string, people: unknown[]) => ({ format: 'visita-sc-jwhub-list', version: 2, kind, createdAt: '2026-12-30T10:00:00Z', source: { loaded: people.length, total: people.length, people: people.length }, groups: [{ congregation: 'Vila Nova', number: '12345', people }] });
    const bundle = {
      format: 'visita-sc-jwhub-bundle', version: 1, createdAt: '2026-12-30T10:00:00Z',
      lists: [
        mk('elder', [{ name: 'Amadeu, José', roles: ['elder', 'rp'] }]),
        mk('ms', [{ name: 'Brito, Pedro', roles: ['ms'] }]),
        mk('rp', [
          { name: 'Amadeu, José', roles: ['elder', 'rp'], pioneerStart: '2026-09-01' },
          { name: 'Costa, Carlos', roles: ['rp'], pioneerStart: '2024-09-01' },
          { name: 'Nova, Ana', roles: ['rp'], pioneerStart: '2026-11-01' },
        ]),
        mk('a2', [{ name: 'Brito, Pedro', roles: ['ms'] }]),
      ],
    };
    const parsed = L.parseAny(bundle);
    expect(parsed.map((l: { kind: string }) => l.kind)).toEqual(['elder', 'ms', 'rp', 'a2']);
    const rpList = L.pick(parsed[2]!, parsed[2]!.groups[0]!.key);
    const sampleCards = [
      card('José Amadeu', '2', 'rp', 'Elder', 'Regular Pioneer'),
      card('Carlos Costa', '3', 'rp', '', 'Regular Pioneer'),
    ];
    const nr = A.newRpInPeriod(sampleCards, { rp: { list: rpList, date: '30/12/2026' } }, { from: '2026-09', to: '2027-02' });
    expect(nr.has).toBe(true);
    expect(nr.count).toBe(2);
    expect(nr.list.map((i) => [i.name, Boolean(i.id), Boolean(i.noCard)])).toEqual([['José Amadeu', true, false], ['Nova, Ana', false, true]]);
  });
  it('marcar só acontece depois da confirmação e com cópia de recuperação', () => {
    expect(ui).not.toMatch(/state\.[a-zA-Z0-9]+\s*=[^=]/);
    for (const m of ui.matchAll(/host\.(mark|clear)\(/g)) expect(ui.slice(Math.max(0, m.index - 500), m.index)).toContain('host.askConfirm(');
    expect(app).toMatch(/mark: function \(jobs\) \{\s*protect\("marcação pelo JW Hub"\);/);
    expect(app).toContain('jwhub: A.jwhubClean(state.jwhub)');
    expect(app).toContain('state.jwhub = A.jwhubClean(d.jwhub)');
  });
  it('PDF e arquivo da Pauta não leem as listas do JW Hub', () => {
    expect(pauta).not.toMatch(/jwhub/i); expect(pdf).not.toMatch(/jwhub/i);
  });
});
