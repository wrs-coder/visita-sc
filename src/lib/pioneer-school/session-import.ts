// Sessões de treino: lê as cartas-modelo (.docx ou .zip com várias) e liga pelo número da designação.
import { SchoolFileError, docxParagraphs, docxXml, openSafeZip, type FileLike } from "./files";
import type { TaskRow } from "./model";

export interface TaskModel { number: number; weekday: number; unit: string; title: string; duration: string; scene: string; instructions: string; notes: string }
export const TASK_FIELDS = ["weekday", "unit", "title", "duration", "scene", "instructions", "notes"] as const;
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const DAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
const LABELS: Record<string, keyof TaskModel | "skip"> = {
  "dia": "weekday", "unidade": "unit", "designacao": "title", "tempo": "duration", "cena": "scene", "cenario": "scene",
  "observacao": "notes", "observacoes": "notes", "instrucoes": "instructions", "participante(s)": "skip", "participantes": "skip",
};

/** Uma carta em Word → designação. Null quando não é uma carta de designação da escola. */
export function parseTaskXml(xml: string): TaskModel | null {
  const got: Partial<Record<keyof TaskModel, string>> = {};
  const rows = xml.match(/<w:tr\b[^>]*?>[\s\S]*?<\/w:tr>/g) ?? [];
  for (const tr of rows) {
    const cells = (tr.match(/<w:tc\b[^>]*?>[\s\S]*?<\/w:tc>/g) ?? []).map(cellLines);
    const key = LABELS[fold((cells[0] ?? []).join(" ")).replace(/:$/, "").trim()];
    if (!key || key === "skip") continue;
    got[key] = (cells[1] ?? []).join("\n").trim();
  }
  const title = got.title ?? "";
  const number = Number(/^\s*(\d{1,2})/.exec(title)?.[1] ?? 0);
  if (!number || !got.instructions) return null;
  const weekday = DAYS.indexOf(fold(got.weekday ?? "").slice(0, 3));
  return {
    number, weekday: weekday > 0 ? weekday : 2, title: title.slice(0, 200), unit: (got.unit ?? "").slice(0, 300), duration: (got.duration ?? "").slice(0, 60),
    scene: (got.scene ?? "").slice(0, 1000), instructions: got.instructions.slice(0, 6000), notes: (got.notes ?? "").slice(0, 1000),
  };
}
function cellLines(tc: string): string[] {
  return docxParagraphs(tc).map((p) => p.replace(/^●\s*/, "● ")).filter(Boolean);
}

/** Aceita um .zip e/ou vários .docx. */
export async function readTaskFiles(files: FileLike[]): Promise<TaskModel[]> {
  const out = new Map<number, TaskModel>();
  const add = (xml: string) => { const m = parseTaskXml(xml); if (m) out.set(m.number, m); };
  for (const f of files) {
    const name = f.name.toLowerCase();
    if (name.endsWith(".doc")) throw new SchoolFileError("oldDoc");
    if (!/\.(docx|zip)$/.test(name)) throw new SchoolFileError("format");
    if (f.size > 10 * 1024 * 1024) throw new SchoolFileError("tooLarge");
    const buf = await f.arrayBuffer();
    if (name.endsWith(".docx")) { add(await docxXml(buf)); continue; }
    const zip = await openSafeZip(buf);
    const docs = Object.values(zip.files).filter((e) => !e.dir && /\.docx$/i.test(e.name) && !/(^|\/)(__MACOSX|\._|~\$)/.test(e.name));
    if (docs.length > 100) throw new SchoolFileError("tooLarge");
    let total = 0;
    for (const d of docs) {
      const inner = await d.async("arraybuffer");
      total += inner.byteLength;
      if (total > 50 * 1024 * 1024) throw new SchoolFileError("tooLarge");
      add(await docxXml(inner));
    }
  }
  if (!out.size) throw new SchoolFileError("noTasks");
  return [...out.values()].sort((a, b) => a.number - b.number);
}

export interface TaskChange { model: TaskModel; current: TaskRow | null; fields: string[] }
/** O que a importação muda. Observação só entra se o arquivo trouxer uma (as suas são mantidas). */
export function taskChanges(models: TaskModel[], tasks: TaskRow[]): TaskChange[] {
  return models.map((model) => {
    const current = tasks.find((t) => t.number === model.number) ?? null;
    const fields = current ? TASK_FIELDS.filter((k) => (k === "notes" ? !current.notes.trim() && !!model.notes : current[k] !== model[k])) : [...TASK_FIELDS];
    return { model, current, fields };
  });
}
