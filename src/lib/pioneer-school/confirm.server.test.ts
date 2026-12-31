import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ rows: {} as Record<string, Record<string, unknown> | null>, gate: true, updates: [] as Record<string, unknown>[] }));
vi.mock("@tanstack/react-start/server", () => ({ getCookie: () => "11111111-1111-4111-8111-111111111111", setCookie: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  rpc: async (name: string) => ({data: name === "pioneer_school_pin_gate" ? m.gate : null,error:null}),
  from: (table: string) => {
    const q = { select: (_s: string) => q, eq: (_k: string,_v: unknown) => q, neq: (_k: string,_v: unknown) => q, order: (_k: string) => q, update: (p: Record<string, unknown>) => {m.updates.push(p);return q;}, maybeSingle: async () => ({data:m.rows[table]??null,error:null}), then: (resolve: (v: {data: unknown;error:null}) => unknown) => Promise.resolve({data:table === "pioneer_school_participants" ? [] : m.rows[table]??null,error:null}).then(resolve) };
    return q;
  },
} }));
import { resolveInvite, saveAnswer } from "./confirm.server";
import type { PublicStudent } from "./confirm.functions";
const cls = { id:"c",school_id:"s",superintendent_id:"u",name:"Turma",start_date:"2027-08-09",end_date:"2027-08-14",location:"Salão",instructor_1:"Instrutor",instructor_2:null,week_start:"08:20",week_end:"16:35",saturday_start:"08:20",saturday_end:"15:20",lunch_start:"12:00",lunch_end:"13:00",break_1:"10:30",break_2:"14:25",book_date:"2027-07-10",book_location:null };
const student={id:"st",school_id:"s",class_id:"c",superintendent_id:"u",full_name:"Aluno QA",congregation:"QA",phone:null,email:"privado@example.com",sex:"m",pin_hash:"hash",no_phone:true,book_format:"digital",lodging:false,nickname:null,status:"confirmed"};
beforeEach(()=>{m.rows={pioneer_school_classes:cls,pioneer_schools:{id:"s",superintendent_id:"u",name:"Escola",link_mode:"pin"},pioneer_school_students:student};m.gate=true;m.updates=[];});
describe("convite público da escola",()=>{
  it("recusa um PIN antes de procurar a pessoa quando o aparelho está bloqueado",async()=>{m.gate=false;expect(await resolveInvite("abcde234","999999")).toEqual({error:"locked"});});
  it("link único sem PIN nunca revela nome, contatos ou turma",async()=>{expect(await resolveInvite("abcde234",undefined)).toEqual({error:"needpin"});});
  it("código malformado recebe não encontrado sem consultar UUID",async()=>{expect(await resolveInvite("invalido!",undefined)).toEqual({error:"notfound"});});
  it("não muda resposta que já foi registrada",async()=>{
    const invite={kind:"student",school:"Escola",cls:{} as PublicStudent["cls"],name:"Aluno",congregation:"QA",phone:null,no_phone:true,book_format:"digital",lodging:false,nickname:null,status:"confirmed"} as PublicStudent;
    expect(await saveAnswer({table:"pioneer_school_students",id:"st",invite},{action:"decline",reason:"personal"})).toEqual({ok:true,invite});expect(m.updates).toEqual([]);
  });
  it("duas respostas simultâneas mostram o que ficou salvo, sem mudar a primeira",async()=>{
    const invite={kind:"student",school:"Escola",cls:{} as PublicStudent["cls"],name:"Aluno",congregation:"QA",phone:null,no_phone:true,book_format:"digital",lodging:false,nickname:null,status:"pending"} as PublicStudent;
    const r=await saveAnswer({table:"pioneer_school_students",id:"st",invite},{action:"decline",reason:"personal"});
    expect(r).toMatchObject({ok:true,invite:{status:"confirmed",book_format:"digital"}});expect(m.updates[0]?.["status"]).toBe("declined");
  });
});
