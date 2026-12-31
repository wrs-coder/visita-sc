import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { mergeElderSuggestions, type ElderSuggestion } from "./elder-suggestions";
export const getElderSuggestions=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator((v)=>z.object({congregationId:z.string().uuid()}).parse(v)).handler(async({data,context})=>{
 const {data:cong,error}=await context.supabase.from("congregations").select("id,name").eq("id",data.congregationId).maybeSingle();if(error)throw error;if(!cong)return [];
 const {supabaseAdmin:db}=await import("@/integrations/supabase/client.server");
 const {data:roles,error:re}=await db.from("user_roles").select("user_id").eq("congregation_id",cong.id).eq("role","elder");if(re)throw re;
 const {data:allowed,error:ae}=await db.from("congregation_access_allowed").select("full_name").eq("congregation_id",cong.id);if(ae)throw ae;
 const ids=(roles??[]).map(r=>r.user_id);const profiles=ids.length?await db.from("profiles").select("full_name").in("id",ids):{data:[],error:null};if(profiles.error)throw profiles.error;
 const list:ElderSuggestion[]=[...(profiles.data??[]).map(p=>({name:p.full_name??"",congregation:cong.name,congregationId:cong.id})),...(allowed??[]).map(p=>({name:p.full_name,congregation:cong.name,congregationId:cong.id}))];return mergeElderSuggestions(list);
});
