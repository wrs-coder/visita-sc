// Abrir no clique completo: o toque que abre não pode também escolher uma opção sob o dedo.
import { useState, type ReactNode } from "react";
import { MoreHorizontal, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
export function SchoolMenu({label,children,showLabel=false}:{label:string;children:ReactNode;showLabel?:boolean}) {
 const [open,setOpen]=useState(false);
 return <DropdownMenu open={open} onOpenChange={setOpen}><DropdownMenuTrigger asChild><Button size={showLabel?"sm":"icon"} variant={showLabel?"outline":"ghost"} className={showLabel?"h-11 gap-1 rounded-full":"h-11 w-11 shrink-0"} aria-label={label} onPointerDown={e=>e.preventDefault()} onClick={()=>setOpen(v=>!v)}>{showLabel?<><Download className="h-4 w-4"/>{label}</>:<MoreHorizontal className="h-4 w-4"/>}</Button></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={8} onEscapeKeyDown={e=>e.stopPropagation()}>{children}</DropdownMenuContent></DropdownMenu>;
}
