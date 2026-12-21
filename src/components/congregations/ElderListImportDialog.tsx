// Revisão da importação da lista de anciãos: liga cada congregação do arquivo à do app
// e mostra o que é novo, o que já estava e quem saiu do arquivo, antes de salvar.
import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { diffList } from "@/lib/elder-list";
import { matchCongregation, type ElderListImport } from "@/lib/elder-list-import";
import type { CodeAccessAllowed } from "@/lib/guest-access.functions";

export interface ElderListSaveGroup { congregationId: string; elders: { fullName: string; jwUsername: string }[]; removeIds: string[]; disconnectRemoved: boolean }

export function ElderListImportDialog({ data, congregations, allowed, onClose, onSave }: {
  data: ElderListImport;
  congregations: { id: string; name: string }[];
  allowed: CodeAccessAllowed[];
  onClose: () => void;
  onSave: (groups: ElderListSaveGroup[]) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [rows, setRows] = useState(() => data.groups.map((g) => { const id = matchCongregation(g, congregations); return { checked: !!id, target: id ?? "" }; }));
  const [dropAbsent, setDropAbsent] = useState(false);
  const [disconnect, setDisconnect] = useState(false);
  const [busy, setBusy] = useState(false);
  const diffs = useMemo(() => data.groups.map((g, i) => {
    const target = rows[i]?.target;
    return target ? diffList(allowed.filter((a) => a.congregationId === target), g.elders) : null;
  }), [data.groups, rows, allowed]);
  const active = rows.map((r, i) => (r.checked && r.target ? i : -1)).filter((i) => i >= 0);
  const repeated = new Set(active.map((i) => rows[i]?.target).filter((id, n, arr) => arr.indexOf(id) !== n));
  const absent = active.reduce((n, i) => n + (diffs[i]?.absent.length ?? 0), 0);
  const count = active.reduce((n, i) => n + (data.groups[i]?.elders.length ?? 0), 0);
  const set = (i: number, patch: Partial<{ checked: boolean; target: string }>) => setRows((p) => p.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const save = async () => {
    setBusy(true);
    const groups: ElderListSaveGroup[] = active.map((i) => ({
      congregationId: rows[i]?.target ?? "", elders: data.groups[i]?.elders ?? [],
      removeIds: dropAbsent ? (diffs[i]?.absent ?? []).map((a) => a.id) : [], disconnectRemoved: dropAbsent && disconnect,
    }));
    const ok = await onSave(groups);
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <Dialog open onOpenChange={(v) => { if (!v && !busy) onClose(); }}>
      <DialogContent className="flex max-h-[90dvh] max-w-md flex-col">
        <DialogHeader><DialogTitle>{t("guestAccess.list.importTitle")}</DialogTitle></DialogHeader>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
          <div className="text-sm">
            <div className="font-medium">{t("guestAccess.list.found", { elders: data.total, congregations: data.groups.length })}</div>
            <div className="text-xs text-muted-foreground">{t("guestAccess.list.onlyNameUser")}</div>
          </div>
          <ul className="divide-y rounded-lg border">
            {data.groups.map((g, i) => {
              const r = rows[i] ?? { checked: false, target: "" };
              const d = diffs[i];
              return (
                <li key={g.congregation} className="space-y-1.5 px-3 py-2">
                  <label className="grid min-h-9 grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-sm">
                    <Checkbox checked={r.checked && !!r.target} disabled={!r.target} onCheckedChange={(v) => set(i, { checked: v === true })} />
                    <span className="min-w-0 truncate font-medium">{g.congregation} ({g.elders.length})</span>
                  </label>
                  <select className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={r.target} aria-label={t("guestAccess.list.chooseFor", { name: g.congregation })}
                    onChange={(e) => set(i, { target: e.target.value, checked: !!e.target.value })}>
                    <option value="">{t("guestAccess.list.choose")}</option>
                    {congregations.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  {r.target && repeated.has(r.target) && r.checked && <div className="text-xs text-destructive">{t("guestAccess.list.repeated")}</div>}
                  {d && r.checked && <div className="text-xs text-muted-foreground">{t("guestAccess.list.diff", { added: d.added.length, same: d.same.length, absent: d.absent.length })}</div>}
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
            {busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}{t("guestAccess.list.save", { count })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
