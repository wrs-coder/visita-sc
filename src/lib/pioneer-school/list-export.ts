import JSZip from "jszip";
import { createJsPdfCompat } from "@/lib/pdf/pdf-engine";
import { needsReplacement, congLabel, orderedParticipants, periodLabel, type ClassRow, type StudentRow, type TaskRow, type ParticipantRow } from "./model";
import { roleLabelPt, taskDay } from "./letters";
export interface SchoolList { title: string; headers: string[]; rows: string[][] }
const esc = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
export function studentList(name: string, cls: ClassRow, list: StudentRow[], reasons: (s: string | null) => string): SchoolList {
 return {title:`${name} — ${cls.name} — ${periodLabel(cls.start_date,cls.end_date)} — ${list.length} alunos`, headers:["Nome","Congregação","Telefone","Situação","Motivo","Livro","Hospedagem"],rows:list.map(s=>[s.full_name,congLabel(s),s.no_phone?"Não tenho":s.phone??"",s.status==="confirmed"?"Aceitou":s.status==="declined"?"Não aceitou":"Aguardando",s.status==="declined"?reasons(s.decline_reason):"",s.book_format==="print"?"Impresso":s.book_format==="digital"?"Digital":s.book_format==="both"?"Ambos":"",s.status==="confirmed"?(s.lodging?"Sim":"Não"):""])};
}
export function sessionList(name:string,cls:ClassRow,tasks:TaskRow[],people:ParticipantRow[],students:StudentRow[]):SchoolList {
 const byId=new Map(students.map(s=>[s.id,s]));
 return {title:`${name} — ${cls.name} — ${periodLabel(cls.start_date,cls.end_date)} — ${students.length} alunos`,headers:["Dia","Unidade","Designação","Tempo","Participantes"],rows:tasks.map(t=>[taskDay(cls,t),t.unit,`${t.number} — ${t.title}`,t.duration,orderedParticipants(people.filter(p=>p.task_id===t.id)).map(p=>`[${roleLabelPt(p)}] ${p.name} — ${p.congregation??""}${needsReplacement(p,byId)?" — Precisa substituir":""}`).join("\n")||"Sem participantes"])};
}
export async function exportSchoolList(data:SchoolList,format:"pdf"|"docx"|"xlsx"):Promise<Blob>{
 if(format==="pdf"){
  const doc=await createJsPdfCompat({unit:"mm",orientation:"l"});const width=(doc.pageW-20)/data.headers.length;let y=10;
  const header=()=>{doc.setFontSize(11);doc.setFont(true);for(const l of doc.splitTextToSize(data.title,doc.pageW-20)){doc.text(l,10,y+4);y+=5;}y+=3;doc.setFontSize(8);data.headers.forEach((h,i)=>doc.text(h,10+i*width,y));y+=6;doc.setFont(false);};header();
  for(const row of data.rows){const lines=row.map(c=>doc.splitTextToSize(c,width-3));const h=Math.max(1,...lines.map(l=>l.length))*4+3;if(y+h>doc.pageH-10){doc.addPage();y=10;header();}for(let offset=0;offset<Math.max(...lines.map(l=>l.length),1);offset++){if(y+5>doc.pageH-10){doc.addPage();y=10;header();}lines.forEach((ls,i)=>{if(ls[offset])doc.text(ls[offset]!,10+i*width,y);});y+=4;}doc.line(10,y,doc.pageW-10,y);y+=3;}
  return doc.output("blob");
 }
 const zip=new JSZip();const relNS="http://schemas.openxmlformats.org/package/2006/relationships";
 if(format==="docx"){
  const para=(s:string)=>`<w:p><w:r><w:t xml:space="preserve">${esc(s)}</w:t></w:r></w:p>`;
  const row=(cells:string[])=>`<w:tr>${cells.map(c=>`<w:tc>${c.split("\n").map(para).join("")}</w:tc>`).join("")}</w:tr>`;
  zip.file("[Content_Types].xml",`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
  zip.file("_rels/.rels",`<Relationships xmlns="${relNS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  zip.file("word/document.xml",`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${para(data.title)}<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:bottom w:val="single" w:sz="4"/><w:insideH w:val="single" w:sz="4"/></w:tblBorders></w:tblPr>${row(data.headers)}${data.rows.map(row).join("")}</w:tbl><w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/></w:sectPr></w:body></w:document>`);
 }else{
  zip.file("[Content_Types].xml",`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`);
  zip.file("_rels/.rels",`<Relationships xmlns="${relNS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file("xl/workbook.xml",`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Lista" sheetId="1" r:id="rId1"/></sheets></workbook>`);
  zip.file("xl/_rels/workbook.xml.rels",`<Relationships xmlns="${relNS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`);
  const col=(i:number)=>String.fromCharCode(65+i);
  zip.file("xl/worksheets/sheet1.xml",`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" state="frozen"/></sheetView></sheetViews><cols>${data.headers.map((_,i)=>`<col min="${i+1}" max="${i+1}" width="32" customWidth="1"/>`).join("")}</cols><sheetData>${[[data.title],data.headers,...data.rows].map((r,i)=>`<row r="${i+1}">${r.map((c,j)=>`<c r="${col(j)}${i+1}" t="inlineStr"><is><t xml:space="preserve">${esc(c)}</t></is></c>`).join("")}</row>`).join("")}</sheetData><autoFilter ref="A2:${col(data.headers.length-1)}${data.rows.length+2}"/></worksheet>`);
 }
 return zip.generateAsync({type:"blob",mimeType:format==="docx"?"application/vnd.openxmlformats-officedocument.wordprocessingml.document":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
