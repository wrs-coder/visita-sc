import {it,expect,vi} from "vitest";
import {schoolRequest} from "./request";
it("uma chamada pendurada termina para a fila preservar a edição",async()=>{vi.useFakeTimers();try{const result=schoolRequest(()=>new Promise(()=>{}));const assertion=expect(result).rejects.toThrow("Network timeout");await vi.advanceTimersByTimeAsync(6000);await assertion;}finally{vi.useRealTimers();}});
it("503 é rede indisponível mas recusas reais continuam recusas",async()=>{await expect(schoolRequest(async()=>{throw {status:503};})).rejects.toBeInstanceOf(TypeError);await expect(schoolRequest(async()=>{throw new Error("Sem permissão");})).rejects.toThrow("Sem permissão");expect(await schoolRequest(async()=>({ok:true}))).toEqual({ok:true});});
