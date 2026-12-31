import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUp,ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { orderedParticipants,moveParticipant,type ParticipantRow } from "@/lib/pioneer-school/model";
import { useSchoolLabels } from "./parts";
export function ReorderParticipants({people,onSave,onClose}:{people:ParticipantRow[];onSave:(ids:string[])=>Promise<boolean>;onClose:()=>void}) {
 const {t}=useTranslation(),labels=useSchoolLabels(); const [list,setList]=useState(()=>orderedParticipants(people)),[busy,setBusy]=useState(false);
 const can=(i:number,d:number)=>!!list[i+d]&&((list[i]?.role==="pioneer")===(list[i+d]?.role==="pioneer"));
 const move=(i:number,d:number)=>{if(!can(i,d))return;setList(old=>moveParticipant(old,i,d));};
 const save=async()=>{setBusy(true);try{if(await onSave(list.map(p=>p.id)))onClose();}finally{setBusy(false);}};
 return <Dialog open onOpenChange={o=>!o&&!busy&&onClose()}><DialogContent className="flex max-h-[90dvh] flex-col"><DialogHeader><DialogTitle>{t("schoolChanges.reorder")}</DialogTitle><DialogDescription>{t("schoolChanges.pioneersFirst")}</DialogDescription></DialogHeader><ul className="min-h-0 divide-y overflow-y-auto">{list.map((p,i)=><li key={p.id} className="flex items-center gap-2 py-2"><span className="min-w-0 flex-1"><span className="mr-1 inline-block rounded-full border border-primary/30 bg-primary/5 px-2 py-0.5 text-xs font-medium text-primary">{labels.role(p)}</span><span className="break-words text-sm">{p.name}</span><span className="block text-xs text-muted-foreground">{p.congregation}</span></span>{([-1,1] as const).map(d=><Button key={d} size="icon" variant="outline" className="h-11 w-11 shrink-0 rounded-full" disabled={busy||!can(i,d)} aria-label={t(d<0?"schoolChanges.moveUp":"schoolChanges.moveDown",{name:p.name})} onClick={()=>move(i,d)}>{d<0?<ArrowUp className="h-4 w-4"/>:<ArrowDown className="h-4 w-4"/>}</Button>)}</li>)}</ul><div className="grid grid-cols-2 gap-2"><Button variant="outline" disabled={busy} onClick={onClose}>{t("common.cancel")}</Button><Button disabled={busy} onClick={()=>void save()}>{t(busy?"schoolChanges.saving":"common.save")}</Button></div></DialogContent></Dialog>;
}
