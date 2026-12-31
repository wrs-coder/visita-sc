import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveBlob } from "@/lib/share";
import { cleanFile } from "@/lib/pioneer-school/model";
import { exportSchoolList, type SchoolList } from "@/lib/pioneer-school/list-export";
export function ListExport({full,filtered,controlledOpen,onOpenChange}:{full:SchoolList;filtered:SchoolList;controlledOpen?:boolean;onOpenChange?:(open:boolean)=>void}){
 const {t}=useTranslation();const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[filter,setFilter]=useState(false),[format,setFormat]=useState<"pdf"|"docx"|"xlsx">("pdf");
 const run=async()=>{setBusy(true);try{const blob=await exportSchoolList(filter?filtered:full,format);await saveBlob(blob,{filename:`${cleanFile(full.title)}.${format}`,mimeType:blob.type});}catch(e){console.error("[Escola] lista:",e);toast.error(t("schoolChanges.exportFail"));}finally{setBusy(false);}};
 return <>{controlledOpen===undefined&&<Button variant="outline" onClick={()=>setOpen(true)}>{t("schoolChanges.exportList")}</Button>}<Dialog open={controlledOpen??open} onOpenChange={o=>{if(!busy){setOpen(o);onOpenChange?.(o);}}}><DialogContent><DialogHeader><DialogTitle>{t("schoolChanges.exportList")}</DialogTitle></DialogHeader><div className="flex gap-2">{[false,true].map(v=><Button key={String(v)} variant={filter===v?"default":"outline"} onClick={()=>setFilter(v)}>{t(v?"schoolChanges.filtered":"schoolChanges.complete")}</Button>)}</div><div className="flex gap-2">{(["pdf","docx","xlsx"] as const).map(v=><Button key={v} variant={format===v?"default":"outline"} onClick={()=>setFormat(v)}>{v.toUpperCase()}</Button>)}</div><Button disabled={busy} onClick={()=>void run()}>{t(busy?"schoolChanges.working":"schoolChanges.generate")}</Button></DialogContent></Dialog></>;
}
