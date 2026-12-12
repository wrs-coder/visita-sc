// Uma consulta que falhou não pode virar lista vazia de sucesso: o aparelho
// deve usar a cópia anterior, não trocar informação completa por incompleta.
export function requireCompleteRead(results: Array<{ error?: unknown }>): void {
  if (results.some((r) => r.error != null)) throw new Error("Não foi possível carregar todas as informações. Usando a cópia do aparelho.");
}
