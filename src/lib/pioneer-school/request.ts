// A slow RPC never blocks a school edit: stable row ids make a queued retry safe.
export async function schoolRequest<T>(send:()=>Promise<T>,deadline=6000):Promise<T>{
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{return await Promise.race([send(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new TypeError("Network timeout na escola")),deadline);})]);}
 catch(err){const status=err&&typeof err==="object"&&"status" in err?Number(err.status):0;
  if([500,502,503,504].includes(status)||(err instanceof Error&&/HTTP\s*50[0234]|service unavailable/i.test(err.message)))throw new TypeError("Network indisponível na escola",{cause:err});
  throw err;
 }finally{if(timer)clearTimeout(timer);}
}
