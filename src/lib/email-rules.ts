// Regra única para e-mails de recuperação: endereços organizacionais não recebem e-mails externos.
const ORG_MARKS = ["jwpub", "bethel"] as const;

/** Verdadeiro quando o servidor do endereço (o que vem depois do @) contém "jwpub" ou "bethel". */
export function isOrgEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const at = email.lastIndexOf("@");
  if (at < 0) return false;
  const domain = email.slice(at + 1).trim().toLowerCase();
  return ORG_MARKS.some((m) => domain.includes(m));
}

/** Texto padrão do aviso (usado também pelo servidor, que não tem tradutor). */
export const ORG_EMAIL_MESSAGE = "Use um e-mail pessoal. Endereços organizacionais (@jwpub / @bethel) não recebem e-mails externos.";
