import { mergeElderSuggestions } from "@/lib/elder-suggestions";
import { describeError } from "@/lib/error-messages";
import { appConfirm } from "@/components/ui/app-dialogs";
import { createFileRoute } from "@tanstack/react-router";
import { readFnWithMirrorSafe } from "@/lib/local-first";
import { useEffect, useState, useCallback, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import {
  listMyCongregations,
  createCongregation,
  updateCongregation,
  deleteCongregation,
  setCongregationActive,
} from "@/lib/congregations.functions";
import {
  listMyElders,
  updateElderBySuper,
  deleteElderBySuper,
  resetElderPasswordBySuper,
} from "@/lib/auth.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Building2, Trash2, Pencil, KeyRound, Copy, Users, UserCog, ChevronDown, Puzzle } from "lucide-react";
import { toast } from "sonner";
import { FileDown, FileUp } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CongregationImportDialog, buildRows } from "@/components/circuit/CongregationImportDialog";
import { parseCongregationFile, congregationsExportHtml, displayName, generateCode } from "@/lib/congregation-import";
import { htmlToDocx, safeFileName, DOCX_MIME } from "@/lib/docx-export";
import { pickFile, saveBlob } from "@/lib/share";
import { supabase } from "@/integrations/supabase/client";
import { BigEvents } from "@/components/circuit/BigEvents";
import { CircuitHeader } from "@/components/circuit/CircuitHeader";
import { ScreenGuide } from "@/components/guide/ScreenGuide";
import { CodeAccessList, type CodeAccessMember } from "@/components/congregations/CodeAccessList";
import { setPendingCodeAccess } from "@/components/congregations/CodeAccessPending";
import { decideCodeAccess, linkCodeAccess, listCodeAccess, revokeCodeAccess, saveAccessList, setAccessListApproval, unblockCodeAccess, type CodeAccessAllowed, type CodeAccessBlock, type CodeAccessDevice } from "@/lib/guest-access.functions";
import { ElderAllowList } from "@/components/congregations/ElderAllowList";
import { ElderListImportDialog, type ElderListSaveGroup } from "@/components/congregations/ElderListImportDialog";
import { JwHubExtensionGuideDialog } from "@/components/congregations/JwHubExtensionGuideDialog";
import { filterElderImportForCongregation, parseElderListFile, type ElderListGroup, type ElderListImport } from "@/lib/elder-list-import";
import { isNativeApp } from "@/lib/whatsapp-open";
import { useCircuits } from "@/hooks/use-circuits";
import { keepActiveCongs } from "@/lib/circuits";
import { useTranslation } from "react-i18next";

interface Elder {
  user_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  username: string | null;
  congregation_id: string | null;
  congregation_name: string;
  elder_position: string | null;
  elder_tab_password_is_creator?: boolean;
  elder_tab_password?: string | null;
}


const POSITION_LABELS: Record<string, string> = {
  coordenador: "Coordenador",
  secretario: "Secretário",
  sup_servico: "Sup. de Serviço",
  corpo: "Corpo de Anciãos",
};

interface Congregation {
  id: string;
  name: string;
  invite_code: string;
  superintendent_id: string;
  is_active?: boolean;
}

export const Route = createFileRoute("/_app/congregacoes")({ component: Page });

function Page() {
  const { user, role } = useAuth();
  const { t } = useTranslation();

  const fnList = useServerFn(listMyCongregations);
  const fnCreate = useServerFn(createCongregation);
  const fnUpdate = useServerFn(updateCongregation);
  const fnDelete = useServerFn(deleteCongregation);
  const fnSetActive = useServerFn(setCongregationActive);
  const fnElders = useServerFn(listMyElders);
  const fnUpdateElder = useServerFn(updateElderBySuper);
  const fnDeleteElder = useServerFn(deleteElderBySuper);
  const fnResetPwd = useServerFn(resetElderPasswordBySuper);
  const fnAccess = useServerFn(listCodeAccess);
  const fnRevokeAccess = useServerFn(revokeCodeAccess);
  const fnUnblockAccess = useServerFn(unblockCodeAccess);
  const fnDecideAccess = useServerFn(decideCodeAccess);
  const [access, setAccess] = useState<CodeAccessDevice[]>([]);
  const [accessBlocks, setAccessBlocks] = useState<CodeAccessBlock[]>([]);
  const [accessAllowed, setAccessAllowed] = useState<CodeAccessAllowed[]>([]);
  const [accessStrict, setAccessStrict] = useState<string[]>([]);
  const [elderImport, setElderImport] = useState<{ data: ElderListImport; onlyCongregation: { id: string; name: string } | null } | null>(null);
  const [extensionGuideOpen, setExtensionGuideOpen] = useState(false);
  const fnSaveList = useServerFn(saveAccessList);
  const fnListApproval = useServerFn(setAccessListApproval);
  const fnLinkAccess = useServerFn(linkCodeAccess);
  const [accessFromCopy, setAccessFromCopy] = useState(false);
  const [accessBusy, setAccessBusy] = useState<string | null>(null);
  const createdImportCodes = useRef<Set<string>>(new Set());
  const [list, setList] = useState<Congregation[]>([]);
  const [allList, setAllList] = useState<Congregation[]>([]);
  const [elders, setElders] = useState<Elder[]>([]);
  const [loading, setLoading] = useState(true);
  const [openNew, setOpenNew] = useState(false);
  const [form, setForm] = useState({ name: "", invite_code: "" });
  const [editing, setEditing] = useState<Congregation | null>(null);
  const [editingElder, setEditingElder] = useState<Elder | null>(null);
  const [pwdElder, setPwdElder] = useState<Elder | null>(null);
  const [newPwd, setNewPwd] = useState("");
  const [busy, setBusy] = useState(false);
  const [importRows, setImportRows] = useState<ReturnType<typeof buildRows> | null>(null);
  const [importCircuit, setImportCircuit] = useState<string | null>(null);
  // Com mais de um circuito, a tela mostra e cria congregações no circuito ativo.
  const { name: profileCircuit, activeId: circuitId, reload: reloadCircuits } = useCircuits();

  const isSuper = role === "superintendent";
  const importCongregations = keepActiveCongs(allList);
  const [section, setSection] = useState<"congregations" | "events">("congregations");
  const [openCong, setOpenCong] = useState<Set<string>>(new Set());
  useEffect(() => {
    try { if (localStorage.getItem("visita-sc:circuit-section") === "events") setSection("events"); } catch { /* noop */ }
    try { const raw = localStorage.getItem("visita-sc:circuit-open"); if (raw) setOpenCong(new Set(JSON.parse(raw) as string[])); } catch { /* noop */ }
  }, []);
  const toggleCong = (id: string) => setOpenCong((prev) => {
    const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id);
    try { localStorage.setItem("visita-sc:circuit-open", JSON.stringify([...n])); } catch { /* noop */ }
    return n;
  });
  const pickSection = (v: "congregations" | "events") => {
    setSection(v);
    try { localStorage.setItem("visita-sc:circuit-section", v); } catch { /* noop */ }
  };

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data: res } = await readFnWithMirrorSafe("congregations:list", () => fnList());
    if (res?.ok) {
      const rows = res.data as Congregation[];
      setAllList(rows);
      setList(keepActiveCongs(rows));
    }
    else if (res) toast.error(res.error);
    const { data: er } = await readFnWithMirrorSafe("congregations:elders", () => fnElders());
    if (er?.ok) setElders(er.data as Elder[]);
    setLoading(false);
  }, [user, fnList, fnElders]);

  // Acessos por código: a lista vem do servidor; sem sinal, mostra a última vista (sem desconectar).
  const loadAccess = useCallback(async () => {
    if (!user) return;
    setAccessBusy((b) => b ?? "load");
    const { data: r, source } = await readFnWithMirrorSafe(`code-access:${user.id}`, () => fnAccess());
    if (r?.ok) {
      setAccess(r.devices); setAccessBlocks(r.blocks ?? []); setAccessAllowed(r.allowed ?? []); setAccessStrict(r.needsApproval ?? []); setAccessFromCopy(source === "local");
      setPendingCodeAccess(user.id, r.devices.filter((d) => !d.approvedAt).map((d) => d.congregationId));
    } else setAccessFromCopy(true);
    setAccessBusy((b) => (b === "load" ? null : b));
  }, [user, fnAccess]);
  useEffect(() => { void loadAccess(); }, [loadAccess]);

  // Desconectar o ancião: sai de todos os aparelhos e o usuário do JW Hub fica bloqueado até ser liberado.
  const disconnectMember = async (m: CodeAccessMember) => {
    const ok = await appConfirm({ title: t("guestAccess.sc.confirmMember"), description: t("guestAccess.sc.confirmMemberDesc", { name: m.name, user: m.jwUsername }), confirmLabel: t("guestAccess.sc.disconnect"), destructive: true });
    if (!ok) return;
    setAccessBusy(`m:${m.key}`);
    try {
      const r = await fnRevokeAccess({ data: { deviceIds: m.devices.map((d) => d.id), block: true } });
      if (!r.ok) { toast.error(r.error); return; }
      toast.success(t("guestAccess.sc.doneMember"));
      await loadAccess();
    } catch {
      toast.error(t("guestAccess.sc.fail"));
    } finally {
      setAccessBusy(null);
    }
  };
  // Aprovar ou recusar pedidos que aguardam (recusar apaga o pedido; o ancião pode pedir de novo).
  const decideAccess = async (targets: CodeAccessDevice[], approve: boolean) => {
    const first = targets[0];
    if (!first) return;
    if (!approve) {
      const ok = await appConfirm({
        title: t("guestAccess.sc.confirmRefuse", { defaultValue: "Recusar este pedido?" }),
        description: t("guestAccess.sc.confirmRefuseDesc", { name: `${first.firstName} ${first.lastName}`, user: first.jwUsername, defaultValue: `${first.firstName} ${first.lastName} (JW Hub: ${first.jwUsername}) não terá acesso. Ele poderá corrigir os dados e pedir de novo.` }),
        confirmLabel: t("guestAccess.sc.refuse", { defaultValue: "Recusar" }), destructive: true,
      });
      if (!ok) return;
    }
    setAccessBusy(targets.length > 1 ? "a:all" : `${approve ? "a" : "r"}:${first.id}`);
    try {
      const r = await fnDecideAccess({ data: { deviceIds: targets.map((d) => d.id), approve } });
      if (!r.ok) { toast.error(r.error); return; }
      if ("skipped" in r && r.skipped) toast.warning(t("schoolChanges.deviceLimit"));
      toast.success(approve
        ? t("guestAccess.sc.approved", { count: r.count, defaultValue: r.count === 1 ? "Acesso aprovado" : `${r.count} acessos aprovados` })
        : t("guestAccess.sc.refused", { defaultValue: "Pedido recusado" }));
      await loadAccess();
    } catch {
      toast.error(t("guestAccess.sc.fail"));
    } finally {
      setAccessBusy(null);
    }
  };
  // Lista prévia de anciãos: salvar (importada ou à mão), remover, exigir aprovação e vincular.
  const saveElderList = async (groups: ElderListSaveGroup[], busyKey: string): Promise<boolean> => {
    setAccessBusy(busyKey);
    try {
      const r = await fnSaveList({ data: { groups } });
      if (!r.ok) { toast.error(r.error); return false; }
      const parts = [t("guestAccess.list.saved", { count: r.saved })];
      if (r.removed) parts.push(t("guestAccess.list.removedCount", { count: r.removed }));
      if (r.approved) parts.push(t("guestAccess.list.approvedCount", { count: r.approved }));
      toast.success(parts.join(" · "));
      await loadAccess();
      return true;
    } catch {
      toast.error(t("guestAccess.list.fail"));
      return false;
    } finally {
      setAccessBusy(null);
    }
  };
  const createElderCongregation = async (group: ElderListGroup) => {
    const used = new Set([...allList.map((c) => c.invite_code.toUpperCase()), ...createdImportCodes.current]);
    const code = generateCode(used);
    const name = displayName(group.congregation, group.number, true);
    try {
      const res = await fnCreate({ data: { name, inviteCode: code, ...(circuitId ? { circuitId } : {}) } });
      if (!res.ok) return { ok: false as const, error: res.error };
      createdImportCodes.current.add(code);
      const created = res.data;
      setAllList((prev) => [...prev, created]);
      setList((prev) => [...prev, { ...created, is_active: true }]);
      void reloadCircuits(true);
      return { ok: true as const, id: created.id, name: created.name };
    } catch (error) {
      console.error("[Congregações] Falha ao criar pela importação:", error);
      return { ok: false as const, error: t("guestAccess.list.fail") };
    }
  };
  const startElderImport = async (onlyCongregation?: { id: string; name: string }) => {
    const file = await pickFile(".csv,.txt,.json,text/csv,application/json");
    if (!file) return;
    try {
      const parsed = await parseElderListFile(file);
      if (!parsed.total) { toast.error(t("guestAccess.list.nothingFound")); return; }
      if (onlyCongregation) {
        const scoped = filterElderImportForCongregation(parsed, onlyCongregation);
        if (!scoped.total) {
          toast.error(t("guestAccess.list.congregationNotInFile", { name: onlyCongregation.name }));
          return;
        }
        setElderImport({ data: scoped, onlyCongregation });
        return;
      }
      setElderImport({ data: parsed, onlyCongregation: null });
    } catch (e) {
      toast.error(describeError(e, t("guestAccess.list.fail")));
    }
  };
  const removeAllowed = async (e: CodeAccessAllowed) => {
    const ok = await appConfirm({ title: t("guestAccess.list.confirmRemove"), description: t("guestAccess.list.confirmRemoveDesc", { name: e.fullName }), confirmLabel: t("guestAccess.list.removeShort"), destructive: true });
    if (!ok) return;
    setAccessBusy(`l:${e.id}`);
    try {
      const r = await fnSaveList({ data: { groups: [{ congregationId: e.congregationId, elders: [], removeIds: [e.id], disconnectRemoved: false }] } });
      if (!r.ok) { toast.error(r.error); return; }
      await loadAccess();
    } catch {
      toast.error(t("guestAccess.list.fail"));
    } finally {
      setAccessBusy(null);
    }
  };
  const toggleStrict = async (congregationId: string, needsApproval: boolean) => {
    setAccessBusy("strict");
    try {
      const r = await fnListApproval({ data: { congregationId, needsApproval } });
      if (!r.ok) { toast.error(r.error); return; }
      setAccessStrict((p) => (needsApproval ? [...new Set([...p, congregationId])] : p.filter((id) => id !== congregationId)));
      toast.success(needsApproval ? t("guestAccess.list.strictOn") : t("guestAccess.list.strictOff"));
    } catch {
      toast.error(t("guestAccess.list.fail"));
    } finally {
      setAccessBusy(null);
    }
  };
  const linkAccess = async (d: CodeAccessDevice, entry: CodeAccessAllowed, keep: "list" | "typed") => {
    setAccessBusy(`a:${d.id}`);
    try {
      const r = await fnLinkAccess({ data: { deviceId: d.id, allowedId: entry.id, keep } });
      if (!r.ok) { toast.error(r.error); return; }
      toast.success(t("guestAccess.list.linked", { name: entry.fullName }));
      await loadAccess();
    } catch {
      toast.error(t("guestAccess.list.fail"));
    } finally {
      setAccessBusy(null);
    }
  };
  const unblockAccess = async (congregationId: string, jwUsername: string) => {
    setAccessBusy(`u:${jwUsername.toLowerCase()}`);
    try {
      const r = await fnUnblockAccess({ data: { congregationId, jwUsername } });
      if (!r.ok) { toast.error(r.reason === "notFound" ? t("guestAccess.sc.unblockNotFound") : t("guestAccess.sc.unblockFail")); return; }
      toast.success(t("guestAccess.sc.unblocked"));
      await loadAccess();
    } catch {
      toast.error(t("guestAccess.sc.unblockFail"));
    } finally {
      setAccessBusy(null);
    }
  };

  const disconnectAccess = async (targets: CodeAccessDevice[], all: boolean) => {
    const first = targets[0];
    if (!first) return;
    const ok = await appConfirm(all
      ? { title: t("guestAccess.sc.confirmAll"), description: t("guestAccess.sc.confirmAllDesc"), confirmLabel: t("guestAccess.sc.disconnect"), destructive: true }
      : { title: t("guestAccess.sc.confirmOne"), description: t("guestAccess.sc.confirmOneDesc", { name: `${first.firstName} ${first.lastName}`, device: first.label || t("guestAccess.sc.unnamed") }), confirmLabel: t("guestAccess.sc.disconnect"), destructive: true });
    if (!ok) return;
    setAccessBusy(all ? "all" : first.id);
    try {
      const r = await fnRevokeAccess({ data: { deviceIds: targets.map((d) => d.id) } });
      if (!r.ok) { toast.error(r.error); return; }
      const gone = new Set(targets.map((d) => d.id));
      setAccess((list) => list.filter((d) => !gone.has(d.id)));
      toast.success(all ? t("guestAccess.sc.doneAll") : t("guestAccess.sc.done"));
      void loadAccess();
    } catch {
      toast.error(t("guestAccess.sc.fail"));
    } finally {
      setAccessBusy(null);
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  if (!isSuper) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Apenas o superintendente acessa esta página.
      </div>
    );
  }

  const create = async () => {
    if (!user) return;
    const name = form.name.trim();
    const code = form.invite_code.trim().toUpperCase();
    if (name.length < 2) {
      toast.error("Informe o nome da congregação");
      return;
    }
    if (!/^[A-Z0-9]{4,12}$/.test(code)) {
      toast.error("Código deve ter 4-12 caracteres (letras/números)");
      return;
    }
    setBusy(true);
    const res = await fnCreate({ data: { name, inviteCode: code, ...(circuitId ? { circuitId } : {}) } });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Congregação criada");
    setForm({ name: "", invite_code: "" });
    setOpenNew(false);
    void reloadCircuits(true);
    load();
  };

  const saveEdit = async () => {
    if (!editing) return;
    const name = editing.name.trim();
    const code = editing.invite_code.trim().toUpperCase();
    if (name.length < 2) {
      toast.error("Nome inválido");
      return;
    }
    if (!/^[A-Z0-9]{4,12}$/.test(code)) {
      toast.error("Código inválido");
      return;
    }
    setBusy(true);
    const res = await fnUpdate({ data: { id: editing.id, name, inviteCode: code } });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Atualizado");
    setEditing(null);
    load();
  };

  const remove = async (id: string) => {
    if (!await appConfirm("Excluir esta congregação? Os dados de visitas relacionadas serão perdidos."))
      return;
    const res = await fnDelete({ data: { id } });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Excluída");
    load();
  };

  // A seleção da congregação ativa foi centralizada no Dashboard.
  // Esta tela serve apenas para cadastro, edição e ativação/inativação.

  const copy = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Código copiado");
  };

  const startImport = async () => {
    const native = isNativeApp();
    const file = await pickFile(native ? ".csv,.docx,.xlsx,text/csv" : ".csv,.docx,.xlsx,.json,text/csv,application/json");
    if (!file) return;
    try {
      if (!native && file.name.toLowerCase().endsWith(".json")) {
        const parsed = await parseElderListFile(file);
        if (!parsed.total) { toast.error(t("guestAccess.list.nothingFound")); return; }
        setElderImport({ data: parsed, onlyCongregation: null });
        return;
      }
      const parsed = await parseCongregationFile(file);
      if (!parsed.items.length) { toast.error("Nenhuma congregação encontrada no arquivo."); return; }
      setImportCircuit(parsed.circuit);
      setImportRows(buildRows(parsed.items, list));
    } catch (e) {
      toast.error(describeError(e, "Não foi possível ler o arquivo."));
    }
  };

  const exportDocx = async () => {
    const date = new Date().toLocaleDateString("pt-BR");
    const circuit = importCircuit ?? profileCircuit;
    const title = circuit ? `Congregações do Circuito ${circuit}` : "Congregações do circuito";
    const blob = await htmlToDocx(title, congregationsExportHtml(list, date));
    await saveBlob(blob, { filename: `${safeFileName(title, "congregacoes")}.docx`, mimeType: DOCX_MIME });
  };

  const activeCount = list.filter((c) => c.is_active !== false).length;

  const toggleActive = async (c: Congregation, next: boolean) => {
    const res = await fnSetActive({ data: { id: c.id, isActive: next } });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    load();
  };

  return (
    <div className="space-y-5">
      <CircuitHeader />
      {section === "congregations" ? <ScreenGuide key="congregations" id="congregations" /> : <ScreenGuide key="bigEvents" id="bigEvents" />}
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {(["congregations", "events"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => pickSection(k)}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium border transition ${section === k ? "bg-primary/15 text-primary border-primary/40" : "bg-muted/40 text-foreground border-transparent"}`}
          >
            {k === "congregations" ? t("circuit.sectionCongregations") : t("circuit.sectionEvents", { defaultValue: "Grandes Eventos" })}
          </button>
        ))}
      </div>
      <div hidden={section !== "congregations"} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div>
          <h1 className="sr-only text-lg font-semibold flex items-center gap-2">
            <Building2 className="h-5 w-5" /> {t("congregations.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {activeCount === 1
              ? t("congregations.activeOne", { count: activeCount })
              : t("congregations.activeMany", { count: activeCount })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        {!isNativeApp() && (
          <Button type="button" variant="outline" size="sm" className="h-10 rounded-full" onClick={() => setExtensionGuideOpen(true)}>
            <Puzzle className="h-4 w-4 mr-1 shrink-0" />
            <span className="sm:hidden">{t("guestAccess.list.extensionGuide.shortButton")}</span>
            <span className="hidden sm:inline">{t("guestAccess.list.extensionGuide.button")}</span>
          </Button>
        )}
        <Button variant="outline" size="sm" className="h-10 rounded-full" onClick={exportDocx} disabled={!list.length}>
          <FileDown className="h-4 w-4 mr-1" /> Exportar
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="h-10 rounded-full" data-guide="cong-new">
              <Plus className="h-4 w-4 mr-1" /> {t("common.new")}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem className="min-h-11" onSelect={() => setOpenNew(true)}><Pencil className="h-4 w-4 mr-2" /> Criar nova</DropdownMenuItem>
            <DropdownMenuItem className="min-h-11" onSelect={() => void startImport()}><FileUp className="h-4 w-4 mr-2" /> Importar de arquivo</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
        {elderImport && (
          <ElderListImportDialog
            data={elderImport.data}
            congregations={elderImport.onlyCongregation ? [elderImport.onlyCongregation] : importCongregations.map((c) => ({ id: c.id, name: c.name }))}
            allowed={accessAllowed}
            onClose={() => setElderImport(null)} onSave={(groups) => saveElderList(groups, "import")} onCreate={createElderCongregation} />
        )}
        {!isNativeApp() && extensionGuideOpen && <JwHubExtensionGuideDialog onClose={() => setExtensionGuideOpen(false)} />}
        {importRows && (
          <CongregationImportDialog open onOpenChange={(v) => { if (!v) setImportRows(null); }} initial={importRows} existing={list}
            onCreate={async (name, code) => { const r = await fnCreate({ data: { name, inviteCode: code, ...(circuitId ? { circuitId } : {}) } }); if (r.ok) void reloadCircuits(true); return r.ok ? { ok: true } : { ok: false, error: r.error }; }}
            onRename={async (id, name, code) => { const r = await fnUpdate({ data: { id, name, inviteCode: code } }); return r.ok ? { ok: true } : { ok: false, error: r.error }; }}
            onDone={load} />
        )}
        <Dialog open={openNew} onOpenChange={setOpenNew}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{t("congregations.newCongregation")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>{t("congregations.name")}</Label>
                <Input
                  className="mt-1"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={t("congregations.namePlaceholder")}
                />
              </div>
              <div>
                <Label>{t("congregations.accessCode")}</Label>
                <Input
                  className="mt-1 font-mono uppercase"
                  value={form.invite_code}
                  onChange={(e) => setForm({ ...form, invite_code: e.target.value.toUpperCase() })}
                  placeholder={t("congregations.accessCodePlaceholder")}
                  maxLength={12}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {t("congregations.accessCodeHint")}
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpenNew(false)}>
                {t("common.cancel")}
              </Button>
              <Button onClick={create} disabled={busy}>
                {busy ? t("congregations.creating") : t("congregations.create")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading && (
        <Card>
          <CardContent className="p-4 text-sm text-muted-foreground">{t("congregations.loading")}</CardContent>
        </Card>
      )}

      {!loading && list.length === 0 && (
        <Card>
          <CardContent className="p-6 text-center">
            <Building2 className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
            <p className="font-medium">{t("congregations.noneRegistered")}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {t("congregations.addFirst")}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2 list-optimized-sm">
        {list.map((c) => {
          const isActive = c.is_active !== false;
          const group = elders.filter((e) => e.congregation_id === c.id);
          const isOpen = openCong.has(c.id);
          return (
            <Card key={c.id} className={`shadow-card ${!isActive ? "opacity-60" : ""}`}>
              <button type="button" onClick={() => toggleCong(c.id)} aria-expanded={isOpen}
                className="flex w-full items-center gap-2 px-4 py-3 text-left">
                <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${isOpen ? "" : "-rotate-90"}`} />
                <span className="flex-1 truncate font-semibold">{c.name}</span>
                {!isActive && <span className="text-[10px] uppercase font-bold bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{t("congregations.inactive")}</span>}
                {(() => { const n = access.filter((d) => d.congregationId === c.id && !d.approvedAt).length; return n > 0 ? (
                  <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-semibold text-destructive-foreground" aria-label={t("guestAccess.sc.pendingBadge", { count: n, defaultValue: `${n} pedidos de acesso aguardando` })}>{n}</span>
                ) : null; })()}
                <span className="text-xs text-muted-foreground">{t("circuit.eldersCount", { count: group.length, defaultValue: "{{count}} anc." })}</span>
              </button>
              <div hidden={!isOpen}>
              <CardContent className="p-4 pt-0 flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate flex items-center gap-2">
                    {c.name}
                    {!isActive && (
                      <span className="text-[10px] uppercase font-bold bg-muted text-muted-foreground px-1.5 py-0.5 rounded">
                        {t("congregations.inactive")}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                    <KeyRound className="h-3 w-3" />
                    <code className="font-mono tracking-wider">{c.invite_code}</code>
                    <button onClick={() => copy(c.invite_code)} className="hover:text-primary">
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Switch
                    checked={isActive}
                    onCheckedChange={(v) => toggleActive(c, v)}
                    aria-label={t("congregations.active")}
                  />
                  <Button size="icon" variant="ghost" onClick={() => setEditing({ ...c })}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => remove(c.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </CardContent>
              <div className="px-4 pb-4">
                {(() => { const mine = access.filter((d) => d.congregationId === c.id); const mineAllowed = accessAllowed.filter((a) => a.congregationId === c.id); return (<div className="space-y-3">
                  <ElderAllowList allowed={mineAllowed} devices={mine} needsApproval={accessStrict.includes(c.id)} fromCopy={accessFromCopy} busy={accessBusy}
                    onToggle={(v) => void toggleStrict(c.id, v)} onImport={() => void startElderImport({ id: c.id, name: c.name })} onRemove={(e) => void removeAllowed(e)}
                    onAdd={(e) => saveElderList([{ congregationId: c.id, elders: [e], removeIds: [], disconnectRemoved: false }], "add")} />
                  <CodeAccessList allowed={mineAllowed} onLink={(d, entry, keep) => void linkAccess(d, entry, keep)} devices={mine} blocks={accessBlocks.filter((b) => b.congregationId === c.id)} fromCopy={accessFromCopy} busy={accessBusy} onRefresh={() => void loadAccess()}
                    onDisconnectMember={(m) => void disconnectMember(m)} onRemoveDevice={(d) => void disconnectAccess([d], false)}
                    onDisconnectAll={() => void disconnectAccess(mine.filter((d) => d.approvedAt), true)} onUnblock={(u) => void unblockAccess(c.id, u)}
                    onDecide={(targets, approve) => void decideAccess(targets, approve)} />
                </div>); })()}
              </div>
              <div className="px-4 pb-4">
                <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">{t("congregations.eldersRegistered")} ({group.length})</div>
                {group.length === 0 ? <p className="text-xs text-muted-foreground">{t("congregations.noElders")}</p> : (
                  <div className="space-y-2">
                      {group.map((e) => (
                        <div
                          key={e.user_id}
                          className="flex flex-col gap-2 p-2 rounded-lg border bg-card"
                        >
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                              <UserCog className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">{e.full_name}</div>
                              <div className="text-xs text-muted-foreground truncate">
                                {POSITION_LABELS[e.elder_position ?? ""] ?? e.elder_position ?? "—"}
                                {e.phone && <> · {e.phone}</>}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <Button
                                size="icon"
                                variant="ghost"
                                title="Redefinir senha"
                                onClick={() => {
                                  setPwdElder(e);
                                  setNewPwd("");
                                }}
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                title="Editar"
                                onClick={() => setEditingElder({ ...e })}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                title="Excluir"
                                onClick={async () => {
                                  if (
                                    !await appConfirm(
                                      `Excluir o ancião "${e.full_name}"? Esta ação é permanente.`,
                                    )
                                  )
                                    return;
                                  const r = await fnDeleteElder({ data: { elderUserId: e.user_id } });
                                  if (!r.ok) {
                                    toast.error(r.error);
                                    return;
                                  }
                                  toast.success("Ancião excluído");
                                  load();
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            </div>
                          </div>
                          {(e.username || e.email) && (
                            <div className="pl-12 -mt-1 space-y-1 text-xs">
                              {e.username && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <span className="shrink-0">Usuário:</span>
                                  <span className="font-mono text-foreground truncate">@{e.username}</span>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-6 w-6 shrink-0"
                                    title="Copiar usuário"
                                    onClick={() => {
                                      navigator.clipboard.writeText(e.username ?? "");
                                      toast.success("Usuário copiado");
                                    }}
                                  >
                                    <Copy className="h-3 w-3" />
                                  </Button>
                                </div>
                              )}
                              {e.email && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <span className="shrink-0">E-mail:</span>
                                  <span className="text-foreground break-all">{e.email}</span>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-6 w-6 shrink-0"
                                    title="Copiar e-mail"
                                    onClick={() => {
                                      navigator.clipboard.writeText(e.email ?? "");
                                      toast.success("E-mail copiado");
                                    }}
                                  >
                                    <Copy className="h-3 w-3" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          )}

                        </div>
                      ))}
                  </div>
                )}
              </div>
              </div>
            </Card>
          );
        })}
      </div>

      </div>


      <div hidden={section !== "events"}>
        <BigEvents active={section === "events"} elders={mergeElderSuggestions([...elders.map(e=>({name:e.full_name??"",congregation:list.find(c=>c.id===e.congregation_id)?.name??"",congregationId:e.congregation_id??""})),...accessAllowed.map(e=>({name:e.fullName,congregation:list.find(c=>c.id===e.congregationId)?.name??"",congregationId:e.congregationId}))].filter(e=>keepActiveCongs(list).some(c=>c.id===e.congregationId)))} />
      </div>

      {/* Edit elder dialog */}
      <Dialog open={!!editingElder} onOpenChange={(o) => !o && setEditingElder(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar ancião</DialogTitle>
          </DialogHeader>
          {editingElder && (
            <div className="space-y-3">
              <div>
                <Label>Nome completo</Label>
                <Input
                  className="mt-1"
                  value={editingElder.full_name}
                  onChange={(e) => setEditingElder({ ...editingElder, full_name: e.target.value })}
                />
              </div>
              <div>
                <Label>Telefone</Label>
                <Input
                  className="mt-1"
                  value={editingElder.phone}
                  onChange={(e) => setEditingElder({ ...editingElder, phone: e.target.value })}
                />
              </div>
              <div>
                <Label>Designação</Label>
                <Select
                  value={editingElder.elder_position ?? ""}
                  onValueChange={(v) => setEditingElder({ ...editingElder, elder_position: v })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="coordenador">Coordenador</SelectItem>
                    <SelectItem value="secretario">Secretário</SelectItem>
                    <SelectItem value="sup_servico">Sup. de Serviço</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingElder(null)}>
              Cancelar
            </Button>
            <Button
              disabled={busy}
              onClick={async () => {
                if (!editingElder) return;
                const pos = editingElder.elder_position;
                if (pos !== "coordenador" && pos !== "secretario" && pos !== "sup_servico") {
                  toast.error("Selecione uma designação válida");
                  return;
                }
                setBusy(true);
                const r = await fnUpdateElder({
                  data: {
                    elderUserId: editingElder.user_id,
                    fullName: editingElder.full_name.trim(),
                    phone: editingElder.phone.trim(),
                    position: pos,
                  },
                });
                setBusy(false);
                if (!r.ok) {
                  toast.error(r.error);
                  return;
                }
                toast.success("Ancião atualizado");
                setEditingElder(null);
                load();
              }}
            >
              {busy ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset password dialog */}
      <Dialog open={!!pwdElder} onOpenChange={(o) => !o && setPwdElder(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Redefinir senha</DialogTitle>
          </DialogHeader>
          {pwdElder && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Definindo nova senha para <strong>{pwdElder.full_name}</strong>.
              </p>
              <div>
                <Label>Nova senha</Label>
                <Input
                  type="text"
                  className="mt-1"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPwdElder(null)}>
              Cancelar
            </Button>
            <Button
              disabled={busy}
              onClick={async () => {
                if (!pwdElder) return;
                if (newPwd.length < 6) {
                  toast.error("Senha deve ter pelo menos 6 caracteres");
                  return;
                }
                setBusy(true);
                const r = await fnResetPwd({
                  data: { elderUserId: pwdElder.user_id, newPassword: newPwd },
                });
                setBusy(false);
                if (!r.ok) {
                  toast.error(r.error);
                  return;
                }
                toast.success("Senha redefinida");
                setPwdElder(null);
                setNewPwd("");
              }}
            >
              {busy ? "Redefinindo..." : "Redefinir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar congregação</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div>
                <Label>Nome</Label>
                <Input
                  className="mt-1"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div>
                <Label>Código de acesso</Label>
                <Input
                  className="mt-1 font-mono uppercase"
                  value={editing.invite_code}
                  onChange={(e) =>
                    setEditing({ ...editing, invite_code: e.target.value.toUpperCase() })
                  }
                  maxLength={12}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button onClick={saveEdit} disabled={busy}>
              {busy ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
