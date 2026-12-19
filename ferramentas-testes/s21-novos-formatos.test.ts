import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as XLSX from '../public/ferramentas/S21_Export/xlsx.full.min.js';
import * as PDFLib from 'pdf-lib';

type Card = { firstname: string; serviceYear: string; sex: string; status: string; months: Array<{ participated: boolean; auxiliary: boolean; studies: number | null; hours: number | null }> };
type Workbook = { wb: { SheetNames: string[]; Sheets: Record<string, unknown> }; controls: Record<string, Array<{ r: number; c: number; checked: boolean }>> };
const base = join(process.cwd(), 'public/ferramentas');
const scope: Record<string, unknown> = { console, Date, URL, PDFLib, XLSX, DOMException, Uint8Array, Int32Array };
const context = createContext(scope);
for (const name of ['S21_Export/pdf-lib.min.js','S21_Export/converter.js','Analisador/analyzer.js','S21_Export/document-reader.js','Analisador/excel-special-reader.js']) runInContext(readFileSync(join(base,name),'utf8'), context);
const L = scope['PDFLib'] as typeof PDFLib;
const R = scope['S21Reader'] as { normalizeFields(f: Record<string, unknown>): Record<string, unknown>; fieldPages(doc: PDFLib.PDFDocument, lib: typeof PDFLib): Promise<{pages:Array<{fields:Record<string,unknown>}>}>; excelCards(book: Workbook, file: string, allow: boolean): Card[]; positional(items:Array<{text:string;x:number;y:number}>, w:number,h:number,file:string,origin:string):Card };
const E = scope['AnalisadorExcel'] as { attendance(book: Workbook): Record<string, Record<string,{ meetings:number|null;total:number|null;average:number|null }>>; read(book:Workbook,file:string):Array<{special?:string;data?:{kind:string;months:Record<string,{count:number;studies:number|null;hours:number|null}>}}> };
const A = scope['Analisador'] as { totalsKind(s:string):string };
const X = scope['XLSX'] as { utils: { aoa_to_sheet(a:unknown[][]):Record<string,unknown>; encode_cell(p:{r:number;c:number}):string } };
function cardBook(title='Pessoa de Teste'): Workbook { const ws:Record<string,unknown>={ '!ref':'A1:AE24' }; const put=(r:number,c:number,v:unknown)=>{ws[X.utils.encode_cell({r,c})]={v,t:typeof v==='number'?'n':'s'};};put(2,1,'Nome:');put(2,3,title);put(3,6,'14/08/1990');put(4,5,'25/08/2007');put(7,1,'Ano de serviço');put(7,5,'Participou no ministério');put(7,8,'Estudos bíblicos');put(7,11,'Pioneiro auxiliar');put(7,14,'Horas');put(7,18,'Observações');put(9,1,'2025/2026');['Setembro','Outubro','Novembro','Dezembro','Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto'].forEach((m,i)=>put(10+i,1,m));put(10,8,88);put(10,18,'126 PUBLICADORES');put(19,14,76);put(19,18,'02 PIONEIROS AUXILIARES');return {wb:{SheetNames:['Grupo'],Sheets:{Grupo:ws}},controls:{Grupo:[{r:3,c:25,checked:true},{r:10,c:6,checked:true},{r:10,c:12,checked:false}]}}; }
describe('novos formatos locais das ferramentas',()=>{
 it('separa os campos com sufixo sem alterar o nome comum',()=>{expect(R.normalizeFields({'900_1_Text_SanSerif_2':'Teste','904_20_S21_Value_2':'56','900_3_CheckBox_2':true})).toEqual({'900_1_Text_SanSerif':'Teste','904_20_S21_Value':'56','900_3_CheckBox':true});});
 it('separa duas páginas e não confunde valores de anos',async()=>{const doc=await L.PDFDocument.create();for(let i=1;i<=2;i++){const pg=doc.addPage();const f=doc.getForm().createTextField('900_1_Text_SanSerif_'+i);f.setText('Pessoa '+i);f.addToPage(pg);const y=doc.getForm().createTextField('900_13_Text_C_SanSerif_'+i);y.setText(String(2025+i));y.addToPage(pg);}doc.catalog.set(L.PDFName.of('AcroForm'),doc.context.obj({Fields:[]}));const rd=await R.fieldPages(doc,L);expect(rd.pages.map(p=>p.fields['900_13_Text_C_SanSerif'])).toEqual(['2026','2027']);});
 it('caixa com valor de nome vazio e aparência Off não é marcada',async()=>{const doc=await L.PDFDocument.create();const pg=doc.addPage();const f=doc.getForm().createTextField('900_1_Text_SanSerif_1');f.setText('Teste');f.addToPage(pg);const b=doc.getForm().createCheckBox('900_10_CheckBox_1');b.addToPage(pg);b.acroField.dict.set(L.PDFName.of('V'),L.PDFName.of(''));doc.catalog.set(L.PDFName.of('AcroForm'),doc.context.obj({Fields:[]}));const rd=await R.fieldPages(doc,L);expect(rd.pages[0]?.fields['900_10_CheckBox']).toBe(false);});
 it('lê células e controles sem converter vazio em zero',()=>{const cards=R.excelCards(cardBook(),'grupo.xlsx',false);expect(cards).toHaveLength(1);expect(cards[0]?.sex).toBe('Female');expect(cards[0]?.months[0]).toMatchObject({participated:true,auxiliary:false,studies:88,hours:null});expect(cards[0]?.months[1]?.studies).toBeNull();});
 it('totais não entram no leitor do Conversor',()=>{expect(()=>R.excelCards(cardBook('TOTAL DOS PUBLICADORES'),'totais.xlsx',false)).toThrow('cartões individuais');});
 it('três títulos de totais são reconhecidos sem criar pessoas',()=>{expect(['TOTAL DOS PUBLICADORES','TOTAL DOS PIONEIROS REGULARES','TOTAL DOS PIONEIROS AUXILIARES'].map(A.totalsKind)).toEqual(['pub','rp','aux']);const rows=E.read(cardBook('TOTAL DOS PIONEIROS AUXILIARES'),'totais.xlsx');expect(rows[0]?.special).toBe('totals');expect(rows[0]?.data?.months['2026-06']).toMatchObject({count:2,studies:null,hours:76});});
 it('S-88 separa anos e lados, ignora média de fórmula zero sem origem e preserva zero explícito',()=>{const ws:Record<string,unknown>={'!ref':'A1:AA39'};const put=(r:number,c:number,v:unknown,f?:string)=>{ws[X.utils.encode_cell({r,c})]={v,t:typeof v==='number'?'n':'s',...(f?{f}:{})};};for(const [r,title] of [[4,'Reunião de fim de semana'],[23,'Reunião de semana']] as const){put(r-2,1,title);for(const c of [1,14]){put(r,c,'Ano de serviço');put(r,c+4,'Número de Reuniões');put(r,c+7,'Assistência Total');put(r,c+10,'Assistência Média Por Semana');put(r+1,c,c===1?'2025/2026':'2026/2027');put(r+2,c,'Setembro');put(r+2,c+4,3);put(r+2,c+7,r===4?(c===1?595:732):(c===1?514:585));put(r+3,c,'Outubro');put(r+3,c+10,0,'IFERROR(A1/B1,0)');put(r+4,c,'Novembro');put(r+4,c+4,0);put(r+4,c+7,0);put(r+4,c+10,0,'IFERROR(A1/B1,0)');}}const data=E.attendance({wb:{SheetNames:['Assistências'],Sheets:{Assistências:ws}},controls:{}});expect(data['2025-09']?.['we']).toMatchObject({meetings:3,total:595});expect(data['2025-09']?.['mw']?.total).toBe(514);expect(data['2026-09']?.['we']?.total).toBe(732);expect(data['2026-09']?.['mw']?.total).toBe(585);expect(data['2026-10']).toBeUndefined();expect(data['2026-11']?.['we']?.total).toBe(0);});
 it('PDF com texto mantém 56 horas sem deduzir pioneiro auxiliar',()=>{const months=['Setembro','Outubro','Novembro','Dezembro','Janeiro','Fevereiro','Mar ¸','Abril','Maio','Junho','Julho','Agosto'];const items=[{text:'Nome:',x:17,y:78},{text:'Pessoa Teste',x:54,y:77},{text:'Data de nascimento:',x:17,y:94},{text:'04/06/1992',x:129,y:94},{text:'Data de batismo:',x:17,y:110},{text:'08/07/2023',x:112,y:110},{text:'2027',x:45,y:189},{text:'✔',x:487,y:94},{text:'✔',x:132,y:214},{text:'7',x:204,y:215},{text:'56',x:347,y:215},...months.map((text,i)=>({text,x:21,y:213+i*20}))];const card=R.positional(items,595,842,'texto.pdf','Página 1');expect(card.months[0]).toMatchObject({hours:56,studies:7,participated:true,auxiliary:false});expect(card.status).toBe('Baptized Publisher');});
});

describe('caixas de seleção em imagens',()=>{
 it('distingue quadrado vazio de quadrado com tique sem usar o texto do OCR',()=>{
  const w=500,h=100,pixels=new Uint8ClampedArray(w*h*4).fill(255);
  const ink=(x:number,y:number)=>{const k=(y*w+x)*4;pixels[k]=0;pixels[k+1]=0;pixels[k+2]=0;};
  for(const x0 of [20,80]) for(let t=0;t<12;t++){ink(x0+t,20);ink(x0+t,31);ink(x0,20+t);ink(x0+11,20+t);}
  for(let t=0;t<6;t++){ink(83+t,23+t);ink(84+t,23+t);}
  const canvas={width:w,height:h,getContext:()=>({getImageData:()=>({data:pixels})})};
  const reader=scope['S21Reader'] as {squares(c:typeof canvas):Array<{checked:boolean}>};
  expect(reader.squares(canvas).map(b=>b.checked)).toEqual([false,true]);
 });
});
