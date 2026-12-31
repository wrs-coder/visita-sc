import { useEffect,useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { PDFDocument } from "pdf-lib";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { taskSettingsOf,taskSettingsSchema,taskTemplate } from "@/lib/pioneer-school/task-settings";
import { schoolTemplate } from "@/lib/pioneer-school/letters";
import type { LetterTemplate } from "@/lib/big-events/letter-template";
import { saveBlob } from "@/lib/share";
import { LetterBoxField,LayoutEditor } from "../LetterFormatting";
import type { ClassRow,ParticipantRow,SchoolRow,TaskRow } from "@/lib/pioneer-school/model";
import type { SchoolStore } from "./use-pioneer-schools";
import { Fold } from "./parts";
export function TaskLetterEditor({store,school,cls,templates,onClose}:{store:SchoolStore;school:SchoolRow;cls:ClassRow;templates:LetterTemplate[];onClose:()=>void}){
 const {t}=useTranslation();const [tpl,setTpl]=useState(()=>taskTemplate(school,schoolTemplate(templates,school.letter_template_id),cls.instructor_1??"")),[busy,setBusy]=useState(false),[closed,setClosed]=useState(new Set<string>()),[preview,setPreview]=useState<Uint8Array|null>(null),[pages,setPages]=useState<number|null>(null);
 const key=`school.taskLetterDraft.${school.id}`;
 useEffect(()=>{try{const raw=localStorage.getItem(key);if(raw){const value=taskSettingsSchema.parse(JSON.parse(raw));setTpl(cur=>({...cur,...value}));}}catch(err){console.error("[Escola] rascunho da carta:",err);}},[key]);
 const change=(value:LetterTemplate)=>{setTpl(value);setPreview(null);setPages(null);try{localStorage.setItem(key,JSON.stringify(taskSettingsOf(value)));}catch(err){console.error("[Escola] rascunho da carta:",err);}};
 const toggle=(k:string)=>setClosed(old=>{const next=new Set(old);if(next.has(k))next.delete(k);else next.add(k);return next;});
 const save=async()=>{setBusy(true);try{if(await store.patch("schools",school.id,{task_letter_settings:taskSettingsOf(tpl)})){localStorage.removeItem(key);toast.success(t("pioneerSchool.saved"));onClose();}}catch(err){console.error("[Escola] salvar carta:",err);toast.error(t("schoolChanges.exportFail"));}finally{setBusy(false);}};
 const generate=async()=>{setBusy(true);try{const task:TaskRow|undefined=store.data.tasks.filter(x=>x.class_id===cls.id).sort((a,b)=>a.weekday-b.weekday||a.number-b.number)[0];if(!task)return;
  const all=store.data.participants.filter(p=>p.task_id===task.id),participant=all[0]??({id:"exemplo",name:"Nome do aluno",role:"pioneer",role_other:null,congregation:"Congregação",phone:null,student_id:"exemplo",status:"pending",sort_order:0,code:"exemplo1"} as ParticipantRow);
  const {taskLetterPdf}=await import("@/lib/pioneer-school/task-letter");const bytes=await taskLetterPdf({tpl,school,cls,task,participant,all:all.length?all:[participant],pin:null});const doc=await PDFDocument.load(bytes);setPreview(bytes);setPages(doc.getPageCount());
 }catch(err){console.error("[Escola] prévia:",err);toast.error(t("schoolChanges.exportFail"));}finally{setBusy(false);}};
 return <Dialog open onOpenChange={o=>!o&&!busy&&onClose()}><DialogContent className="flex max-h-[92dvh] max-w-2xl flex-col"><DialogHeader><DialogTitle>{t("schoolChanges.editLetter")}</DialogTitle><DialogDescription>{t("schoolChanges.allSchoolClasses")}</DialogDescription></DialogHeader><div className="min-h-0 space-y-3 overflow-y-auto">
  {(["opening","closing","signoff","signature"] as const).map(k=><Fold key={k} open={!closed.has(k)} onToggle={()=>toggle(k)} title={t(`schoolChanges.${k}`)}><div className="border-t p-3"><LetterBoxField tpl={{...tpl,...(k==="signoff"?{reminders:tpl.signoff}:k==="signature"?{highlight:tpl.signature}:{})}} k={k==="signoff"?"reminders":k==="signature"?"highlight":k} label={t(`schoolChanges.${k}`)} rows={k==="opening"?6:3} onChange={value=>change({...value,...(k==="signoff"?{signoff:value.reminders,reminders:tpl.reminders}:k==="signature"?{signature:value.highlight,highlight:tpl.highlight}:{})})}/></div></Fold>)}
  <Fold open={!closed.has("layout")} onToggle={()=>toggle("layout")} title={t("schoolChanges.appearance")}><div className="space-y-2 border-t p-3"><p className="text-xs text-muted-foreground">{t("schoolChanges.uniformInfo")}</p><LayoutEditor autoHint={t("schoolChanges.morePages")} value={tpl.layout} onChange={value=>{const next={...tpl};if(value)next.layout=value;else delete next.layout;change(next);}}/></div></Fold>
  {pages!==null&&<p className="text-sm" aria-live="polite">{t("schoolChanges.previewPages",{count:pages})}{pages>1?` · ${t("schoolChanges.morePages")}`:""}</p>}
 </div><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={()=>void generate()}>{t("schoolChanges.preview")}</Button>{preview&&<Button variant="outline" onClick={()=>void saveBlob(new Blob([preview as BlobPart],{type:"application/pdf"}),{filename:"Previa da designação.pdf",mimeType:"application/pdf"})}>{t("schoolChanges.downloadPreview")}</Button>}<Button className="ml-auto" disabled={busy} onClick={()=>void save()}>{t(busy?"schoolChanges.saving":"common.save")}</Button></div></DialogContent></Dialog>;
}
