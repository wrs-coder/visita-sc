import { MAX_CARDS, newCard, type AgendaPayload } from "./agenda";

/** Only another topic; preserve the snapshot without sharing mutable S-21 data. */
export function copyAnalysisCard(payload: AgendaPayload, sourceId: string, cardId: string, targetId: string): AgendaPayload | null {
  if (sourceId === targetId) return null;
  const source = payload.blocks.find(b => b.id === sourceId);
  const target = payload.blocks.find(b => b.id === targetId);
  const card = source?.cards.find(c => c.id === cardId);
  if (!target || target.cards.length >= MAX_CARDS || card?.type !== "analysis" || !card.analysis) return null;
  const copy = newCard("analysis", { analysis: structuredClone(card.analysis), perm: card.perm, hidden: card.hidden });
  // Reimport replaces sections by key. A copied snapshot must survive that replacement.
  copy.analysis!.key = `copy-${copy.id}`.slice(0, 30);
  return { ...payload, blocks: payload.blocks.map(b => b.id === targetId ? { ...b, cards: [...b.cards, copy] } : b) };
}