import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog,DialogContent,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { saveBlob } from "@/lib/share";
import { waUrl,waPhone } from "@/lib/whatsapp-confirm";
export function TaskShare({file,text,phone,onClose}:{file:File;text:string;phone:string;onClose:()=>void}){
 const {t}=useTranslation();const [message,setMessage]=useState(text),[number,setNumber]=useState(phone),[busy,setBusy]=useState(false);
 const digits=waPhone(number);
 const copy=async()=>{try{await navigator.clipboard.writeText(message);}catch(e){console.error("[Escola] copiar:",e);toast.error(t("schoolChanges.exportFail"));}};
 const share=async()=>{setBusy(true);try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],text:message,title:file.name});}else{await copy();await saveBlob(file,{filename:file.name,mimeType:file.type});toast.info(t("schoolChanges.attachHint"));}}catch(e){if((e as Error).name!=="AbortError"){console.error("[Escola] compartilhar:",e);toast.error(t("schoolChanges.exportFail"));}}finally{setBusy(false);}};
 return <Dialog open onOpenChange={o=>!o&&!busy&&onClose()}><DialogContent><DialogHeader><DialogTitle>{t("schoolChanges.sendPdf")}</DialogTitle></DialogHeader><Input aria-label={t("pioneerSchool.phone")} value={number} onChange={e=>setNumber(e.target.value)}/><p className="break-words text-sm">{file.name}</p><Textarea aria-label={t("schoolChanges.message")} rows={10} value={message} onChange={e=>setMessage(e.target.value)}/><Button onClick={()=>void copy()}>{t("schoolChanges.copyMessage")}</Button><Button onClick={()=>void saveBlob(file,{filename:file.name,mimeType:file.type})}>{t("schoolChanges.downloadPdf")}</Button>{digits ? <a href={waUrl(digits,message)} target="_blank" rel="noopener noreferrer">{t("schoolChanges.openWa")}</a> : <Button disabled>{t("schoolChanges.openWa")}</Button>}<Button disabled={busy} onClick={()=>void share()}>{t("schoolChanges.sharePdf")}</Button><p className="text-xs text-muted-foreground">{t("schoolChanges.attachHint")}</p></DialogContent></Dialog>;
}
