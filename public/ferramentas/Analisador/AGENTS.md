# Architecture
- Inline and drawer S-21 editors share the existing on-device card fields; summaries recalculate on Save or leaving the card, so editing never changes the Visita SC app.
- Optional per-person tri-state confirmations live in the analysis snapshot and override classification lists, never monthly report values, so old backups retain automatic rules and corrected analyses keep the SC's review.
- Suggested Progress visits store only their periods in the snapshot and recompute numbers from the loaded cards each time, so card corrections flow into the comparison and saved backups keep winning over suggestions.
- Per-person review marks (state.reviewed: name+birth key with a data signature) live in the analysis snapshot and reopen when identity or months change, never when the group changes, so they stay independent from closing a group and from report numbers.
- The pendencies center and the global search only regroup existing card warnings and the totals check; they never recalculate or classify, so numbers cannot drift from the summaries.
- "Guardado" is shown only after the on-device write resolves; one last recovery copy (IndexedDB key "recovery", localStorage fallback) is taken before imports, card replacement and opening another analysis, and "Limpar tudo" deletes it, because a failed write must never look like success.
- The Analisador service worker serves the cached page after 3 s without a network answer, so weak signal never blocks opening.
