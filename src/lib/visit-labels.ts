// Textos da tela para códigos guardados no banco (ninguém deve ler "lunch" ou
// "esposa_sc_substituto" num resumo ou relatório). Código desconhecido sai como está.
type T = (key: string) => string;

const COMPANION_FOR = new Set(["superintendente", "esposa", "sc_substituto", "esposa_sc_substituto", "sc_pastor", "esposa_sc_pastor"]);
const MEAL = new Set(["breakfast", "lunch", "dinner"]);

/** "esposa_sc_substituto" → "Esposa do S.C Substituto". */
export function companionForLabel(t: T, code: string | null | undefined): string | null {
  const c = (code ?? "").trim();
  if (!c) return null;
  return COMPANION_FOR.has(c) ? t(`fieldStudies.companionRoles.${c}`) : c;
}

/** "lunch" → "Almoço". */
export function mealTypeLabel(t: T, code: string | null | undefined): string | null {
  const c = (code ?? "").trim();
  if (!c) return null;
  return MEAL.has(c) ? t(`meals.${c}`) : c;
}
