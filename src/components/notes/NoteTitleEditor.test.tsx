// @vitest-environment happy-dom
import {afterEach,describe,expect,it,vi} from "vitest";
import {act} from "react";
import {createRoot,type Root} from "react-dom/client";
import {useNoteTitleEditor,type NoteTitleState} from "./NoteTitleEditor";
(globalThis as unknown as {IS_REACT_ACT_ENVIRONMENT:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
let root:Root|undefined;let host:HTMLDivElement|undefined;
afterEach(async()=>{if(root)await act(async()=>root!.unmount());host?.remove();});
describe("Enter no título",()=>{
 it("insere a quebra com o editor ativo e preserva negrito",async()=>{
  let state:NoteTitleState|undefined;const save=vi.fn();
  function Test(){state=useNoteTitleEditor({noteId:"qa",title:"Primeira",titleHtml:"<p><strong>Primeira</strong></p>",placeholder:"Título",autoFocus:false,onChange:save});return null;}
  host=document.createElement("div");document.body.append(host);root=createRoot(host);
  await act(async()=>{root!.render(<Test/>);});
  await act(async()=>{await vi.waitFor(()=>expect(state?.editor?.isInitialized).toBe(true));});
  const editor=state!.editor!;
  // onCreate is asynchronous in TipTap; wait for the same ready event the UI uses.
  await act(async()=>{editor.commands.setTextSelection(9);const e=new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true});editor.view.dom.dispatchEvent(e);expect(e.defaultPrevented).toBe(true);expect(editor.getHTML()).toContain("<br>");});
  await act(async()=>{editor.commands.insertContent("Segunda");});
  expect(editor.getHTML()).toContain("<strong>Segunda</strong>");
  expect(save).toHaveBeenLastCalledWith(expect.objectContaining({titleHtml:expect.stringContaining("<br>")}));
 });
});
