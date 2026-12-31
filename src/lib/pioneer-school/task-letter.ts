// Carta oficial da sessão: dados uniformes, ordem salva e Nota do ensaio da turma.
import { PDFDocument, PDFName, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { loadLetterFonts, winAnsi, type LetterFontBytes } from "@/lib/big-events/letter-render";
import { boxStyleOf, resolveLetterColors, sanitizeLayout, type LetterTemplate } from "@/lib/big-events/letter-template";
import { parseRuns, type Run } from "@/lib/big-events/letter-markup";
import { waPhone, waUrl } from "@/lib/whatsapp-confirm";
import { orderedParticipants, rehearsalText, periodLabel, type ClassRow, type ParticipantRow, type SchoolRow, type TaskRow } from "./model";
import { taskTemplate } from "./task-settings";
import { roleLabelPt, schoolLink, taskDay } from "./letters";
const W=595,H=842;
export async function taskLetterPdf(o:{tpl:LetterTemplate;school:SchoolRow;cls:ClassRow;task:TaskRow;participant:ParticipantRow;all:ParticipantRow[];pin:string|null},fontBytes?:LetterFontBytes|null):Promise<Uint8Array>{
 const {school,cls,task,participant:me,all,pin}=o;
 // The caller may supply a draft for preview; saved school settings are already resolved by the caller.
 const tpl=o.tpl, layout=sanitizeLayout(tpl.layout),M=layout?.side??48,CW=W-M*2,S=layout?.size??10.5,lead=S*1.42*(layout?.gap??1),bottom=layout?.bottom??48,top=H-(layout?.top??56);
 const bytes=fontBytes===undefined?await loadLetterFonts():fontBytes,doc=await PDFDocument.create();doc.setTitle(`Designação ${task.number} — ${me.name}`);
 let f:PDFFont,b:PDFFont,it:PDFFont,bi:PDFFont,clean=winAnsi;
 if(bytes){doc.registerFontkit(fontkit);[f,b,it,bi]=await Promise.all([doc.embedFont(bytes.serif,{subset:true}),doc.embedFont(bytes.serifBold,{subset:true}),doc.embedFont(bytes.serifItalic,{subset:true}),doc.embedFont(bytes.serifBold,{subset:true})]);clean=s=>s.replace(/\u00A0/g," ").replace(/[\u200B-\u200D\uFEFF]/g,"").replace(/●/g,"•");}
 else [f,b,it,bi]=await Promise.all([doc.embedFont(StandardFonts.TimesRoman),doc.embedFont(StandardFonts.TimesRomanBold),doc.embedFont(StandardFonts.TimesRomanItalic),doc.embedFont(StandardFonts.TimesRomanBoldItalic)]);
 const [ar,ag,ab]=resolveLetterColors(tpl.colors).title,ACCENT=rgb(ar,ag,ab),INK=rgb(.15,.16,.19),MUTED=rgb(.42,.44,.48),GREEN=rgb(.07,.5,.3),WHITE=rgb(1,1,1);
 const wrap=(s:string,font:PDFFont,size:number,width:number):string[]=>clean(s).split("\n").flatMap(para=>{const out:string[]=[];let line="";for(const word of para.split(/\s+/).filter(Boolean)){const n=line?`${line} ${word}`:word;if(line&&font.widthOfTextAtSize(n,size)>width){out.push(line);line="";}for(const char of word){if(line&&font.widthOfTextAtSize(line+char,size)>width){out.push(line);line="";}line+=char;}line+=" ";}return [...out,line.trimEnd()];});
 let page:PDFPage=doc.addPage([W,H]),y=top;
 const links=new Map<PDFPage,unknown[]>();
 const link=(x:number,bt:number,w:number,h:number,uri:string)=>links.set(page,[...(links.get(page)??[]),doc.context.register(doc.context.obj({Type:"Annot",Subtype:"Link",Rect:[x,bt,x+w,bt+h],Border:[0,0,0],A:{Type:"Action",S:"URI",URI:PDFString.of(uri)}}))]);
 const ensure=(h:number)=>{if(y-h<bottom){page=doc.addPage([W,H]);y=top;}};
 const text=(s:string,x:number,width:number,font=f,size=S,color=INK,l=size*1.42)=>{for(const line of wrap(s,font,size,width)){ensure(l);page.drawText(line,{x,y:y-size,size,font,color});y-=l;}};
 const fontOf=(r:Run)=>r.bold?(r.italic?bi:b):(r.italic?it:f);
 const rich=(value:string,k:"opening"|"closing"|"reminders"|"highlight")=>{
  const style=boxStyleOf(tpl,k),size=style.size??S,l=size*1.42*(layout?.gap??1);y-=style.above;
  for(const para of value.split("\n")){
   const runs=parseRuns(clean(para));let x=M;ensure(l);
   // Measure complete words; long tokens alone may wrap, never overlap the margin.
   for(const run of runs){const font=fontOf(run);for(const token of run.text.match(/\S+\s*|\s+/g)??[]){const tw=font.widthOfTextAtSize(token,size);if(x>M&&x+tw>W-M){y-=l;ensure(l);x=M;}
    const draw=(part:string)=>{const w=font.widthOfTextAtSize(part,size);if(run.mark)page.drawRectangle({x,y:y-size*1.2,width:w,height:size*1.4,color:rgb(.93,.93,.88)});page.drawText(part,{x,y:y-size,size,font,color:INK});x+=w;};
    if(tw<=CW)draw(token);else for(const ch of token){if(x+font.widthOfTextAtSize(ch,size)>W-M){y-=l;ensure(l);x=M;}draw(ch);}
   }}y-=l;
  }y-=style.below;
 };
 const center=(s:string,font:PDFFont,size:number,color=INK)=>{for(const line of wrap(s,font,size,CW)){ensure(size*1.5);page.drawText(line,{x:(W-font.widthOfTextAtSize(line,size))/2,y:y-size,size,font,color});y-=size*1.5;}};
 center("ESCOLA DO SERVIÇO DE PIONEIRO",b,15,ACCENT);center([cls.name,periodLabel(cls.start_date,cls.end_date)].filter(Boolean).join(" · "),b,S);y-=8;
 text(me.student_id?"Prezado(a) aluno(a):":"Prezado(a) irmão(ã):",M,CW);y-=2;text([me.name,me.congregation?`— ${me.congregation}`:""].join(" "),M+24,CW-24,b,S);y-=8;
 rich(tpl.opening,"opening");y-=10;
 const labelW=Math.min(86,CW*.2);
 const row=(label:string,value:string)=>{if(!value.trim())return;const lines=wrap(value,f,S,CW-labelW);ensure(lines.length*lead+5<=top-bottom?lines.length*lead+5:lead*2);page.drawText(label,{x:M,y:y-S,size:S,font:b,color:ACCENT});text(value,M+labelW,CW-labelW,f,S,INK,lead);y-=5;};
 row("Dia:",taskDay(cls,task));row("Unidade:",task.unit);row("Designação:",task.title);row("Tempo:",task.duration);row("Cena:",task.scene);row("Instruções:",task.instructions);y-=4;ensure(lead*3);
 text("Participante(s):",M,CW,b,S,ACCENT,lead);y-=3;
 const active=orderedParticipants(all.filter(p=>p.status!=="declined"||p.id===me.id));
 active.forEach(p=>{
  const wa=waPhone(p.phone),gap=6,badgeSize=Math.min(9,S),role=clean(roleLabelPt(p)),roleW=Math.min(76,CW*.17),waW=wa?Math.min(65,CW*.14):0,phoneW=p.phone?CW*.19:0,rest=CW-roleW-waW-phoneW-gap*4,nameW=rest*.56,congW=rest*.44;
  const fields=[{value:p.name,width:nameW,font:f,color:INK},{value:p.congregation??"",width:congW,font:f,color:MUTED},{value:p.phone??"",width:phoneW,font:f,color:MUTED}];
  const roleLines=wrap(role,b,badgeSize,roleW-8),lines=fields.map(c=>c.width>0?wrap(c.value,c.font,S,c.width):[]),height=Math.max(roleLines.length*(badgeSize*1.4)+6,...lines.map(ls=>ls.length*lead),lead)+6;
  ensure(height);const rowY=y,badgeH=roleLines.length*badgeSize*1.4+5,r=3;
  page.drawSvgPath(`M ${r} 0 H ${roleW-r} Q ${roleW} 0 ${roleW} ${r} V ${badgeH-r} Q ${roleW} ${badgeH} ${roleW-r} ${badgeH} H ${r} Q 0 ${badgeH} 0 ${badgeH-r} V ${r} Q 0 0 ${r} 0 Z`,{x:M,y:rowY,borderColor:ACCENT,borderWidth:.5});
  roleLines.forEach((s,i)=>page.drawText(s,{x:M+4,y:rowY-badgeSize-2-i*badgeSize*1.4,size:badgeSize,font:b,color:ACCENT}));
  let x=M+roleW+gap;fields.forEach((c,i)=>{(lines[i]??[]).forEach((s,j)=>page.drawText(s,{x,y:rowY-S-j*lead,size:S,font:c.font,color:c.color}));x+=c.width+gap;});
  if(wa){const label="WhatsApp",size=Math.min(9,S),w=b.widthOfTextAtSize(label,size);x=W-M-waW;page.drawText(label,{x,y:rowY-size,size,font:b,color:GREEN});link(x,rowY-size-3,w,size+7,waUrl(wa,""));}y=rowY-height;
 });
 row("Observações:",task.notes);y-=6;rich(tpl.closing,"closing");y-=6;ensure(60);
 const lb="Confirmar designação",bw=b.widthOfTextAtSize(lb,S)+36,bx=(W-bw)/2;page.drawRectangle({x:bx,y:y-24,width:bw,height:24,color:ACCENT});page.drawText(lb,{x:bx+18,y:y-16,size:S,font:b,color:WHITE});link(bx,y-24,bw,24,schoolLink(school,cls,me));y-=32;if(pin)center(`PIN: ${pin}`,b,S);
 y-=6;rich(tpl.signoff,"reminders");rich(tpl.signature,"highlight");
 const rehearsal=rehearsalText(cls);if(rehearsal){y-=12;ensure(lead*2);text("Nota:",M,CW,b);text(`Ensaio: ${rehearsal}`,M,CW);}
 for(const [p,l]of links)p.node.set(PDFName.of("Annots"),doc.context.obj(l as never[]));return doc.save({useObjectStreams:false});
}
// Defaults for callers constructing an unsaved example, without copying invitation text.
export { taskTemplate };
