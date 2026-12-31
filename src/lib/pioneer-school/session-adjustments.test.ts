// @vitest-environment happy-dom
import {describe,it,expect} from "vitest";
import {emptyRehearsal,legacyRehearsals,sortAvailableStudents,studentHasNoPhone,taskTemplate,taskSettingsOf} from "./task-settings";
import {orderedParticipants,moveParticipant,rehearsalText,type ClassRow,type TaskRow,type ParticipantRow,type StudentRow,type SchoolRow} from "./model";
import {taskMessage} from "./letters";
import {schoolReorderSchema,schoolPatchSchema} from "./write-schema";
import {defaultTemplate} from "../big-events/letter-template";
const task={id:"t",class_id:"c",number:1,weekday:2,unit:"5(b)",title:"Oficial",instructions:"Manter",rehearsal_date:"2027-08-09",rehearsal_time:"18:00"} as TaskRow;
const cls={id:"c",name:"Turma",...emptyRehearsal()} as ClassRow;
const person=(id:string,role:string,order:number)=>({id,name:id,role,sort_order:order,status:"pending",task_id:"t",congregation:"Central"} as ParticipantRow);
describe("regras das sessões da escola",()=>{
 it("nova turma tem ensaio vazio mesmo com ensaio nas designações antigas",()=>{expect(rehearsalText(emptyRehearsal())).toBe("");expect(legacyRehearsals(cls,[task])).toEqual([]);});
 it("preserva conjuntos antigos diferentes para escolha por turma",()=>{const old={id:"c"} as ClassRow;expect(legacyRehearsals(old,[task,{...task,rehearsal_time:"19:00"},task,{...task,class_id:"outra"}])).toHaveLength(2);});
 it("limpar ensaio explicitamente não ressuscita o legado",()=>{expect(legacyRehearsals(cls,[task])).toEqual([]);});
 it("mensagem usa ensaio da turma, nunca o da sessão",()=>{const p=person("Ana","pioneer",0);const text=taskMessage(task,p,[p],"SC",12,{...cls,rehearsal_date:"2027-08-10",rehearsal_time:"20:00"});expect(text).toContain("10/08/2027 · 20:00");expect(text).not.toContain("18:00");});
 it("alunos sem parte primeiro, com partes no fim por quantidade e nome",()=>{const students=[{id:"b",full_name:"Bruno"},{id:"a",full_name:"Ana"},{id:"c",full_name:"Carlos"}] as StudentRow[];expect(sortAvailableStudents(students,new Map([["a",[{task,participant:person("a","pioneer",0)}]]])).map(s=>s.id)).toEqual(["b","c","a"]);});
 it("indica sem telefone declarado ou vazio, sem confundir número inválido",()=>{expect(studentHasNoPhone({phone:null,no_phone:false})).toBe(true);expect(studentHasNoPhone({phone:"99999999",no_phone:true})).toBe(true);expect(studentHasNoPhone({phone:"inválido",no_phone:false})).toBe(false);});
 it("reordena dentro dos grupos e mantém todos os pioneiros primeiro",()=>{const list=orderedParticipants([person("Morador","householder",0),person("P1","pioneer",1),person("P2","pioneer",2),person("Publicador","publisher",3)]);expect(moveParticipant(list,1,-1).map(p=>p.id)).toEqual(["P2","P1","Morador","Publicador"]);expect(moveParticipant(list,2,-1)).toEqual(list);expect(moveParticipant(list,3,-1).map(p=>p.id)).toEqual(["P1","P2","Publicador","Morador"]);expect(list[0]?.id).toBe("P1");});
 it("configuração compartilhada aplica textos e assinatura sem alterar convite",()=>{const base={...defaultTemplate(),opening:"Convite"};const school:SchoolRow={id:"s",name:"Escola",superintendent_id:"u",circuit_id:null,link_mode:"personal",elderly_age:65,letter_template_id:null,created_at:"",updated_at:"",task_letter_settings:{opening:"Introdução",closing:"Encerramento",signoff:"Seu irmão,",signature:"SC"}};expect(taskTemplate(school,base)).toMatchObject({opening:"Introdução",closing:"Encerramento",signature:"SC"});expect(base.opening).toBe("Convite");expect(taskTemplate({} as SchoolRow,base).opening).not.toBe("Convite");expect(taskSettingsOf(taskTemplate(school,base)).signature).toBe("SC");});
 it("valida reordenação completa sem ids repetidos e campos de ensaio/carta",()=>{const id="11111111-1111-4111-8111-111111111111";expect(schoolReorderSchema.safeParse({task_id:id,ids:[id,id]}).success).toBe(false);expect(schoolPatchSchema.parse({kind:"classes",id,patch:emptyRehearsal()}).patch).toEqual(emptyRehearsal());expect(()=>schoolPatchSchema.parse({kind:"schools",id,patch:{task_letter_settings:{opening:"x"}}})).toThrow();});
});
