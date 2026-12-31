export interface ElderSuggestion { name:string; congregation:string; congregationId:string }
/** Não confundir homônimos de congregações diferentes. */
export function mergeElderSuggestions(list:ElderSuggestion[]):ElderSuggestion[]{
 const seen=new Set<string>();return list.filter(x=>{const key=`${x.congregationId}:${x.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()}`;if(!x.name.trim()||seen.has(key))return false;seen.add(key);return true;}).sort((a,b)=>a.name.localeCompare(b.name));
}
