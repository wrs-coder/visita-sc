// Revisão da importação da lista de anciãos: liga cada congregação do arquivo à do app
// e mostra o que é novo, o que já estava e quem saiu do arquivo, antes de salvar.
import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { diffList } from "@/lib/elder-list";
import { matchCongregation, type ElderListGroup, type ElderListImport } from "@/lib/elder-list-import";
import type { CodeAccessAllowed } from "@/lib/guest-access.functions";

export interface ElderListSaveGroup { congregationId: string; elders: { fullName: string; jwUsername: string }[]; removeIds: string[]; disconnectRemoved: boolean }
export type ElderListCreateResult = { ok: true; id: string; name: string } | { ok: false; error: string };
type Row = { matched: boolean; mode: "existing" | "create" | "ignore"; target: string; checked: boolean; error?: string };

export function ElderListImportDialog({ data, congregations, allowed, onClose, onSave, onCreate }: {
  data: ElderListImport;
  congregations: { id: string; name: string }[];
  allowed: CodeAccessAllowed[];
  onClose: () => void;
  onSave: (groups: ElderListSaveGroup[]) => Promise<boolean>;
  onCreate: (group: ElderListGroup) => Promise<ElderListCreateResult>;
}) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Row[]>(() => data.groups.map((g) => {
    const id = matchCongregation(g, congregations);
    return id
      ? { matched: true, mode: "existing", target: id, checked: true }
      : { matched: false, mode: "ignore", target: "", checked: false };
  }));
  const [dropAbsent, setDropAbsent] = useState(false);
  const [disconnect, setDisconnect] = useState(false);
  const [busy, setBusy] = useState(false);
  const diffs = useMemo(() => data.groups.map((g, i) => {
    const target = rows[i]?.target;
    return target ? diffList(allowed.filter((a) => a.congregationId === target), g.elders) : null;
  }), [data.groups, rows, allowed]);
  const active = rows.map((r, i) => {
    if (!r.checked) return -1;
    if (r.mode === "create") return i;
    return r.target ? i : -1;
  }).filter((i) => i >= 0);
  const repeated = new Set(active.map((i) => rows[i]?.mode === "existing" ? rows[i]?.target : "").filter((id, n, arr) => id && arr.indexOf(id) !== n));
  const absent = active.reduce((n, i) => n + (diffs[i]?.absent.length ?? 0), 0);
  const count = active.reduce((n, i) => n + (data.groups[i]?.elders.length ?? 0), 0);
  const createCount = active.filter((i) => rows[i]?.mode === "create").length;
  const set = (i: number, patch: Partial<Row>) => setRows((p) => p.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const save = async () => {
    setBusy(true);
    let working: Row[] = rows.map((r) => {
      const next = { ...r };
      delete next.error;
      return next;
    });
    let failures = 0;
    for (const i of active) {
      if (working[i]?.mode !== "create") continue;
      const group = data.groups[i];
      if (!group) continue;
      try {
        const result = await onCreate(group);
        if (result.ok) working[i] = { matched: true, mode: "existing", target: result.id, checked: true };
        else { working[i] = { ...working[i]!, error: result.error }; failures++; }
      } catch (error) {
        console.error("[Lista de anciãos] Falha ao criar congregação:", error);
        working[i] = { ...working[i]!, error: t("guestAccess.list.fail") };
        failures++;
      }
    }
    setRows(working);
    const groups: ElderListSaveGroup[] = working.flatMap((r, i) => {
      if (!r.checked || r.mode !== "existing" || !r.target) return [];
      const group = data.groups[i];
      if (!group) return [];
      const diff = diffList(allowed.filter((a) => a.congregationId === r.target), group.elders);
      return [{ congregationId: r.target, elders: group.elders, removeIds: dropAbsent ? diff.absent.map((a) => a.id) : [], disconnectRemoved: dropAbsent && disconnect }];
    });
    let saved = false;
    try {
      saved = groups.length ? await onSave(groups) : failures === 0;
    } catch (error) {
      console.error("[Lista de anciãos] Falha ao salvar importação:", error);
    }
    setBusy(false);
    if (saved && failures === 0) onClose();
  };

  const selector = (g: ElderListGroup, i: number, r: Row) => (
    <select className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={r.target} aria-label={t("guestAccess.list.chooseFor", { name: g.congregation })}
      onChange={(e) => set(i, { target: e.target.value, checked: !!e.target.value, mode: "existing" })}>
      <option value="">{t("guestAccess.list.choose")}</option>
      {congregations.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  );

  return (
    <Dialog open onOpenChange={(v) => { if (!v && !busy) onClose(); }}>
      <DialogContent className="flex max-h-[90dvh] max-w-md flex-col">
        <DialogHeader><DialogTitle>{t("guestAccess.list.importTitle")}</DialogTitle><DialogDescription className="sr-only">{t("guestAccess.list.onlyNameUser")}</DialogDescription></DialogHeader>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
          <div className="text-sm">
            <div className="font-medium">{t("guestAccess.list.found", { elders: data.total, congregations: data.groups.length })}</div>
            <div className="text-xs text-muted-foreground">{t("guestAccess.list.onlyNameUser")}</div>
            {data.source === "jwhub-extension" && <div className="mt-1 text-xs text-muted-foreground">{t("guestAccess.list.fromExtension")}</div>}
          </div>
          {data.warnings?.map((warning) => <p key={warning} className="rounded-lg bg-muted/50 p-2 text-xs text-muted-foreground">{warning}</p>)}
          <ul className="divide-y rounded-lg border">
            {data.groups.map((g, i) => {
              const r = rows[i] ?? { matched: false, mode: "ignore", target: "", checked: false };
              const d = diffs[i];
              return (
                <li key={`${g.congregation}-${g.number ?? ""}`} className="space-y-2 px-3 py-2">
                  {r.matched ? (
                    <label className="grid min-h-9 grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-sm">
                      <Checkbox checked={r.checked && !!r.target} disabled={!r.target} onCheckedChange={(v) => set(i, { checked: v === true })} />
                      <span className="min-w-0 truncate font-medium">{g.congregation} ({g.elders.length})</span>
                    </label>
                  ) : (
                    <div className="flex items-center gap-2 text-sm">
                      <span className="min-w-0 flex-1 truncate font-medium">{g.congregation} ({g.elders.length})</span>
                      <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">{t("guestAccess.list.new")}</span>
                    </div>
                  )}
                  {!r.matched && (
                    <div className="grid grid-cols-1 gap-1 text-xs" role="radiogroup" aria-label={t("guestAccess.list.actionFor", { name: g.congregation })}>
                      {(["create", "existing", "ignore"] as const).map((mode) => (
                        <label key={mode} className="flex min-h-8 items-center gap-2 rounded-md px-2 py-1">
                          <input type="radio" name={`elder-group-${i}`} value={mode} checked={r.mode === mode} onChange={() => set(i, { mode, checked: mode !== "ignore", target: mode === "create" ? "" : r.target })} />
                          <span>{t(`guestAccess.list.${mode === "existing" ? "chooseExisting" : mode}`)}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {(r.matched || r.mode === "existing") && selector(g, i, r)}
                  {r.target && r.mode === "existing" && repeated.has(r.target) && r.checked && <div className="text-xs text-destructive">{t("guestAccess.list.repeated")}</div>}
                  {d && r.checked && r.mode === "existing" && <div className="text-xs text-muted-foreground">{t("guestAccess.list.diff", { added: d.added.length, same: d.same.length, absent: d.absent.length })}</div>}
                  {r.error && <div role="alert" className="text-xs text-destructive">{r.error}</div>}
                </li>
              );
            })}
          </ul>
          {data.skippedNoUser > 0 && <p className="text-xs text-muted-foreground">{t("guestAccess.list.skippedNoUser", { count: data.skippedNoUser })}</p>}
          {data.skippedOther > 0 && <p className="text-xs text-muted-foreground">{t("guestAccess.list.skippedOther", { count: data.skippedOther })}</p>}
          {absent > 0 && (
            <div className="space-y-2 rounded-lg border p-3">
              <label className="grid min-h-9 grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-sm">
                <Checkbox checked={dropAbsent} onCheckedChange={(v) => { setDropAbsent(v === true); if (v !== true) setDisconnect(false); }} />
                <span>{t("guestAccess.list.dropAbsent", { count: absent })}</span>
              </label>
              {dropAbsent && (
                <label className="grid min-h-9 grid-cols-[auto_minmax(0,1fr)] items-center gap-2 pl-6 text-sm">
                  <Checkbox checked={disconnect} onCheckedChange={(v) => setDisconnect(v === true)} />
                  <span>{t("guestAccess.list.disconnectAbsent")}</span>
                </label>
              )}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button type="button" className="h-11 w-full rounded-full" disabled={busy || !active.length || repeated.size > 0} onClick={() => void save()}>
            {busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}{createCount ? t("guestAccess.list.saveCreate", { count, create: createCount }) : t("guestAccess.list.save", { count })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
