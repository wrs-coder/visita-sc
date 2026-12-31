import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { rehearsalText, type ClassRow, type TaskRow } from "@/lib/pioneer-school/model";
import { emptyRehearsal, legacyRehearsals, REHEARSAL_KEYS, type Rehearsal } from "@/lib/pioneer-school/task-settings";
import { Fold } from "./parts";
export function RehearsalFields({cls,tasks,onSave}:{cls:ClassRow;tasks:TaskRow[];onSave:(p:Partial<ClassRow>)=>Promise<boolean>}) {
 const {t}=useTranslation(); const [open,setOpen]=useState(false),[busy,setBusy]=useState(false);
 const [form,setForm]=useState<Rehearsal>(()=>({...emptyRehearsal(),...Object.fromEntries(REHEARSAL_KEYS.map(k=>[k,cls[k]??(k==="rehearsal_notes"?"":null)]))}));
 const old=legacyRehearsals(cls,tasks);
 const save=async()=>{setBusy(true);try{if(await onSave({...form,rehearsal_notes:form.rehearsal_notes?.trim()??""}))toast.success(t("pioneerSchool.saved"));}finally{setBusy(false);}};
 return <Fold open={open} onToggle={()=>setOpen(v=>!v)} title={t("schoolChanges.rehearsal")}><div className="space-y-3 border-t p-3">
  <p className="text-xs text-muted-foreground">{t("schoolChanges.classRehearsal",{name:cls.name})}</p>
  {old.length>0&&<div className="space-y-2 rounded-xl border p-3"><p className="text-xs">{t("schoolChanges.legacyRehearsal")}</p>{old.map((r,i)=><Button key={i} type="button" variant="outline" className="h-auto min-h-11 w-full whitespace-normal text-left" onClick={()=>setForm({...r,rehearsal_notes:r.rehearsal_notes??""})}>{rehearsalText(r)}</Button>)}</div>}
  <div className="grid grid-cols-2 gap-2">{(["rehearsal_date","rehearsal_time"] as const).map(k=><div key={k} className="min-w-0 space-y-1"><Label htmlFor={`${k}-${cls.id}`}>{t(`schoolChanges.${k}`)}</Label><Input id={`${k}-${cls.id}`} type={k==="rehearsal_date"?"date":"time"} value={form[k]??""} onChange={e=>setForm({...form,[k]:e.target.value||null})}/></div>)}</div>
  <Label htmlFor={`rehearsal_location-${cls.id}`}>{t("schoolChanges.rehearsal_location")}</Label><Input id={`rehearsal_location-${cls.id}`} maxLength={160} value={form.rehearsal_location??""} onChange={e=>setForm({...form,rehearsal_location:e.target.value||null})}/>
  <Label htmlFor={`rehearsal_notes-${cls.id}`}>{t("schoolChanges.rehearsal_notes")}</Label><Textarea id={`rehearsal_notes-${cls.id}`} maxLength={1000} value={form.rehearsal_notes??""} onChange={e=>setForm({...form,rehearsal_notes:e.target.value})}/>
  <Button className="h-11 w-full" disabled={busy} onClick={()=>void save()}>{t(busy?"schoolChanges.saving":"common.save")}</Button>
 </div></Fold>;
}
