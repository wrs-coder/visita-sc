import {createServerFn} from "@tanstack/react-start";
import {requireSupabaseAuth} from "@/integrations/supabase/auth-middleware";
import {eventCreateSchema} from "./create-schema";
export const createCircuitEvent=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(v=>eventCreateSchema.parse(v)).handler(async({data,context})=>{
 const role=await context.supabase.from("user_roles").select("id").eq("user_id",context.userId).eq("role","superintendent").limit(1);if(role.error||!role.data?.length)throw new Error("Somente o superintendente cria eventos.");
 const {supabaseAdmin:db}=await import("@/integrations/supabase/client.server");
 if(data.circuit_id){const c=await db.from("circuits").select("id").eq("id",data.circuit_id).eq("superintendent_id",context.userId).maybeSingle();if(c.error||!c.data)throw new Error("Circuito não autorizado.");}
 const tomb=await db.from("sync_tombstones").select("row_id").eq("table_name","circuit_big_events").eq("row_id",data.id);if(tomb.error)throw tomb.error;if(tomb.data?.length)throw new Error("Evento apagado; inicie uma nova criação.");
 const {parts,...event}=data;
 const prior=await db.from("circuit_big_events").select("*").eq("id",data.id).maybeSingle();if(prior.error)throw prior.error;if(prior.data&&prior.data.superintendent_id!==context.userId)throw new Error("Evento não autorizado.");
 if(!prior.data){const r=await db.from("circuit_big_events").upsert({...event,superintendent_id:context.userId},{onConflict:"id",ignoreDuplicates:true});if(r.error)throw r.error;}
 const saved=await db.from("circuit_big_events").select("*").eq("id",data.id).eq("superintendent_id",context.userId).single();if(saved.error)throw saved.error;
 const current=await db.from("circuit_big_event_parts").select("sort_order").eq("event_id",data.id);if(current.error)throw current.error;
 const orders=new Set((current.data??[]).map(p=>p.sort_order));const fresh=parts.filter(p=>!orders.has(p.sort_order));
 if(fresh.length){const r=await db.from("circuit_big_event_parts").upsert(fresh.map(p=>({...p,event_id:data.id,superintendent_id:context.userId})),{onConflict:"id",ignoreDuplicates:true});if(r.error)throw r.error;}
 return saved.data;
});
