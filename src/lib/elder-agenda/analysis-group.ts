// Agrupa, só na exibição, os cartões do Analisador de um mesmo tópico sob "Análise da congregação".
// Com um só cartão do Analisador no tópico, ele aparece sozinho com o próprio nome.
export type CardGroupItem<C> = { kind: "card"; card: C } | { kind: "analysisGroup"; cards: C[] };

export function groupAnalysisCards<C extends { type: string }>(cards: C[]): CardGroupItem<C>[] {
  const analysis = cards.filter((c) => c.type === "analysis");
  if (analysis.length < 2) return cards.map((card) => ({ kind: "card", card }));
  const out: CardGroupItem<C>[] = [];
  let placed = false;
  for (const card of cards) {
    if (card.type !== "analysis") out.push({ kind: "card", card });
    else if (!placed) { out.push({ kind: "analysisGroup", cards: analysis }); placed = true; }
  }
  return out;
}
