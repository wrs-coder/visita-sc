import {describe,it,expect,vi,beforeEach} from "vitest";
const rpc=vi.hoisted(()=>vi.fn());
vi.mock("@/integrations/supabase/client.server",()=>({supabaseAdmin:{rpc}}));
import {reorderParticipants} from "./write.server";
beforeEach(()=>rpc.mockReset());
describe("gravação atômica da ordem",()=>{
 it("envia dono, designação e lista completa sem alterar respostas ou contatos",async()=>{const rows=[{id:"p1",sort_order:0,status:"confirmed",phone:"99999999"}];rpc.mockResolvedValue({data:rows,error:null});expect(await reorderParticipants("owner","task",["p1"])).toEqual({ok:true,rows});expect(rpc).toHaveBeenCalledExactlyOnceWith("reorder_school_participants",{_owner:"owner",_task:"task",_ids:["p1"]});});
 it("propaga recusa da operação sem reportar lista parcial como salva",async()=>{rpc.mockResolvedValue({data:null,error:{message:"A lista mudou"}});const consoleError=vi.spyOn(console,"error").mockImplementation(()=>{});await expect(reorderParticipants("owner","task",["p1"])).rejects.toThrow("A lista mudou");consoleError.mockRestore();});
});
