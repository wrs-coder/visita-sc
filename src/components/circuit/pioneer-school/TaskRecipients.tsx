import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog,DialogContent,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { orderedParticipants, type ParticipantRow } from "@/lib/pioneer-school/model";
export function TaskRecipients({people,busy,onExport,onClose}:{people:ParticipantRow[];busy:boolean;onExport:(p:ParticipantRow[])=>Promise<void>;onClose:()=>void}){
 const {t}=useTranslation();const [ids,setIds]=useState(new Set(people.map(p=>p.id)));
 return <Dialog open onOpenChange={o=>!o&&!busy&&onClose()}><DialogContent><DialogHeader><DialogTitle>{t("schoolChanges.chooseLetters")}</DialogTitle></DialogHeader><div className="flex gap-2"><Button onClick={()=>setIds(new Set(people.map(p=>p.id)))}>{t("schoolChanges.all")}</Button><Button onClick={()=>setIds(new Set(people.filter(p=>p.role==="pioneer").map(p=>p.id)))}>{t("schoolChanges.onlyPioneers")}</Button></div><div className="max-h-80 overflow-y-auto">{orderedParticipants(people).map(p=><label key={p.id} className="flex min-h-11 items-center gap-2"><Checkbox checked={ids.has(p.id)} onCheckedChange={v=>setIds(old=>{const n=new Set(old);if(v)n.add(p.id);else n.delete(p.id);return n;})}/><span>{p.name} · {t(`pioneerSchool.roles.${p.role}`,{defaultValue:p.role})}</span></label>)}</div><Button disabled={busy||!ids.size} onClick={()=>void onExport(people.filter(p=>ids.has(p.id)))}>{t(busy?"schoolChanges.working":"schoolChanges.generate")}</Button></DialogContent></Dialog>;
}
