import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getElderSuggestions } from "@/lib/elder-suggestions.functions";
import { readFnWithMirrorSafe } from "@/lib/local-first";
export function ElderSuggestions({congregationId,id}:{congregationId:string|null|undefined;id:string}){
 const fn=useServerFn(getElderSuggestions);
 const q=useQuery({queryKey:["elder-suggestions",congregationId],enabled:!!congregationId,queryFn:async()=>{const r=await readFnWithMirrorSafe(`elder-suggestions:${congregationId}`,()=>fn({data:{congregationId:congregationId!}}));return r.data??[];}});
 return <datalist id={id}>{(q.data??[]).map(x=><option key={`${x.congregationId}:${x.name}`} value={x.name}>{x.congregation}</option>)}</datalist>;
}
