// Carta da designação da sessão de treino (PDF), no formato do modelo da escola: uma por participante.
import { PDFDocument, PDFName, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { loadLetterFonts, winAnsi, type LetterFontBytes } from "@/lib/big-events/letter-render";
import { resolveLetterColors, type LetterTemplate } from "@/lib/big-events/letter-template";
import { waPhone, waUrl } from "@/lib/whatsapp-confirm";
import { orderedParticipants, rehearsalText, periodLabel, type ClassRow, type ParticipantRow, type SchoolRow, type TaskRow } from "./model";
import { roleLabelPt, schoolLink, taskDay } from "./letters";

const W = 595, H = 842, M = 48, CW = W - M * 2;
export async function taskLetterPdf(o: { tpl: LetterTemplate; school: SchoolRow; cls: ClassRow; task: TaskRow; participant: ParticipantRow; all: ParticipantRow[]; pin: string | null }, fontBytes?: LetterFontBytes | null): Promise<Uint8Array> {
  const { tpl, school, cls, task, participant: me, all, pin } = o;
  const bytes = fontBytes === undefined ? await loadLetterFonts() : fontBytes;
  const doc = await PDFDocument.create();
  doc.setTitle(`Designação ${task.number} — ${me.name}`);
  let f: PDFFont, b: PDFFont, it: PDFFont;
  let clean = winAnsi;
  if (bytes) {
    doc.registerFontkit(fontkit);
    [f, b, it] = await Promise.all([doc.embedFont(bytes.serif, { subset: true }), doc.embedFont(bytes.serifBold, { subset: true }), doc.embedFont(bytes.serifItalic, { subset: true })]) as [PDFFont, PDFFont, PDFFont];
    clean = (s) => s.replace(/\u00A0/g, " ").replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/●/g, "•");
  } else [f, b, it] = await Promise.all([doc.embedFont(StandardFonts.TimesRoman), doc.embedFont(StandardFonts.TimesRomanBold), doc.embedFont(StandardFonts.TimesRomanItalic)]) as [PDFFont, PDFFont, PDFFont];
  const [ar, ag, ab] = resolveLetterColors(tpl.colors).title;
  const ACCENT = rgb(ar, ag, ab), INK = rgb(0.15, 0.16, 0.19), MUTED = rgb(0.42, 0.44, 0.48), GREEN = rgb(0.07, 0.5, 0.3), WHITE = rgb(1, 1, 1);

  const wrap = (s: string, font: PDFFont, size: number, width: number): string[] => clean(s).split("\n").flatMap((para) => {
    const out: string[] = []; let line = "";
    for (const w of para.split(/\s+/).filter(Boolean)) { const n = line ? `${line} ${w}` : w; if (line && font.widthOfTextAtSize(n, size) > width) { out.push(line); line = w; } else line = n; }
    return [...out, line];
  });
  let page: PDFPage = doc.addPage([W, H]), y = H - 56;
  const links = new Map<PDFPage, unknown[]>();
  const link = (x: number, bottom: number, w: number, h: number, uri: string) => links.set(page, [...(links.get(page) ?? []), doc.context.register(doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [x, bottom, x + w, bottom + h], Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(uri) } }))]);
  const ensure = (h: number) => { if (y - h < 48) { page = doc.addPage([W, H]); y = H - 56; } };
  const text = (s: string, x: number, width: number, font = f, size = 10.5, color = INK, lead = size * 1.42) => { for (const l of wrap(s, font, size, width)) { ensure(lead); page.drawText(l, { x, y: y - size, size, font, color }); y -= lead; } };
  const center = (s: string, font: PDFFont, size: number, color = INK) => { const c = clean(s); page.drawText(c, { x: (W - font.widthOfTextAtSize(c, size)) / 2, y: y - size, size, font, color }); y -= size * 1.5; };

  center("ESCOLA DO SERVIÇO DE PIONEIRO", b, 15, ACCENT);
  center([cls.name, periodLabel(cls.start_date, cls.end_date)].filter(Boolean).join(" · "), b, 10.5); y -= 8;
  text(me.student_id ? "Prezado(a) aluno(a):" : "Prezado(a) irmão(ã):", M, CW); y -= 2;
  text([me.name, me.congregation ? `— ${me.congregation}` : ""].join(" "), M + 24, CW - 24, b, 11.5); y -= 8;
  text("Não vemos a hora de receber você na Escola do Serviço de Pioneiro. Estamos todos ansiosos para receber o encorajamento espiritual e a excelente instrução que o escravo fiel e prudente vai dar por meio dessa escola. Gostaríamos muito que você pudesse cumprir com uma designação na semana da escola. Estes são os detalhes da sua designação:", M, CW); y -= 10;
  const row = (label: string, value: string, font = f) => { if (!value.trim()) return; ensure(18); page.drawText(clean(label), { x: M, y: y - 10.5, size: 10.5, font: b, color: ACCENT }); text(value, M + 86, CW - 86, font); y -= 5; };
  row("Dia:", taskDay(cls, task)); row("Unidade:", task.unit); row("Designação:", task.title); row("Tempo:", task.duration); row("Cena:", task.scene); row("Instruções:", task.instructions);
  y -= 4; ensure(40);
  page.drawText("Participante(s):", { x: M, y: y - 10.5, size: 10.5, font: b, color: ACCENT });
  const active = orderedParticipants(all.filter((p) => p.status !== "declined" || p.id === me.id));
  active.forEach((p, i) => {
    ensure(70);
    const top = y, wa = waPhone(p.phone);
    const badge=clean(roleLabelPt(p)), badgeWidth=Math.min(CW-86-96,b.widthOfTextAtSize(badge,9)+10);
    page.drawRectangle({x:M+86,y:y-14,width:badgeWidth,height:15,borderColor:ACCENT,borderWidth:0.6});
    text(badge, M + 91, CW - 91 - 96, b, 9, ACCENT);
    text(`${String.fromCharCode(97 + i)}. ${p.name}`, M + 86, CW - 86 - 96, b);
    text([p.congregation, p.phone ? `Tel. ${p.phone}` : ""].filter(Boolean).join(" · "), M + 99, CW - 99 - 96, f, 9, MUTED);
    if (wa) { const s = "[Enviar WhatsApp]", w = b.widthOfTextAtSize(s, 8.5), x = W - M - w; page.drawText(s, { x, y: top - 26, size: 8.5, font: b, color: GREEN }); link(x, top - 29, w, 13, waUrl(wa, "")); }
    y -= 3;
  });
  row("Observações:", task.notes); y -= 6;
  text("Por favor, confirme que você recebeu e que aceita essa designação pelo botão abaixo. Obrigado.", M, CW); y -= 6;
  ensure(60);
  const lb = "Confirmar designação", bw = b.widthOfTextAtSize(lb, 11) + 36, bx = (W - bw) / 2;
  page.drawRectangle({ x: bx, y: y - 24, width: bw, height: 24, color: ACCENT }); page.drawText(lb, { x: bx + 18, y: y - 16, size: 11, font: b, color: WHITE });
  link(bx, y - 24, bw, 24, schoolLink(school, cls, me)); y -= 32;
  if (pin) center(`PIN: ${pin}`, b, 10.5);
  y -= 6; text(tpl.signoff || "Seu irmão,", M + CW / 2, CW / 2); text(tpl.signature || cls.instructor_1 || "", M + CW / 2, CW / 2, it, 12.5, ACCENT);
  const rehearsal = rehearsalText(task);
  if (rehearsal) { y -= 12; text("Nota:", M, CW, b); text(`Ensaio: ${rehearsal}`, M, CW); }
  for (const [p, l] of links) p.node.set(PDFName.of("Annots"), doc.context.obj(l as never[]));
  return doc.save({ useObjectStreams: false });
}
