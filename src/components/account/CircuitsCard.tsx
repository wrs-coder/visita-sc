// Meu Perfil → Circuitos: renomear, adicionar e escolher o circuito ativo.
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Pencil, Plus, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useCircuits } from "@/hooks/use-circuits";
import { createCircuit, renameCircuit } from "@/lib/circuits.functions";
import { cn } from "@/lib/utils";

export function CircuitsCard() {
  const { t } = useTranslation();
  const { refresh } = useAuth();
  const { circuits, activeId, multi, choose, reload } = useCircuits();
  const fnCreate = useServerFn(createCircuit);
  const fnRename = useServerFn(renameCircuit);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  // Ao abrir o Perfil, confere a lista no servidor (outro aparelho pode ter mudado).
  useEffect(() => { void reload(true); }, [reload]);
  const nameOf = (n: string) => n.trim() || t("account.circuits.unnamed");

  const run = async (work: () => Promise<{ ok: boolean; error?: string }>, done: string) => {
    setBusy(true);
    try {
      const r = await work();
      if (!r.ok) { toast.error(r.error ?? t("account.circuits.needsCloud")); return false; }
      await reload(true);
      void refresh();
      toast.success(done);
      return true;
    } catch {
      toast.error(t("account.circuits.needsCloud"));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveRename = async (id: string) => {
    const name = draft.trim();
    if (!name) return;
    if (await run(() => fnRename({ data: { id, name } }), t("profile.circuitUpdated"))) setEditing(null);
  };
  const saveNew = async () => {
    const name = newName.trim();
    if (!name) return;
    if (await run(() => fnCreate({ data: { name } }), t("account.circuits.created"))) { setAdding(false); setNewName(""); }
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" /> {multi ? t("account.circuits.title") : t("profile.circuit")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="divide-y rounded-2xl border">
          {circuits.map((c) => {
            const isActive = c.id === activeId;
            return (
              <li key={c.id} className="p-3">
                {editing === c.id ? (
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void saveRename(c.id); }}>
                    <Input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={60} autoFocus
                      aria-label={t("profile.circuitId")} placeholder={t("profile.circuitPlaceholder")} className="min-w-0 flex-1" />
                    <Button type="submit" size="sm" disabled={busy || !draft.trim()}>{t("account.circuits.save")}</Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>{t("common.cancel")}</Button>
                  </form>
                ) : (
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                    <button
                      type="button"
                      disabled={!multi}
                      onClick={() => { choose(c.id); toast.success(t("account.circuits.switched", { name: nameOf(c.name) })); }}
                      aria-label={t("account.circuits.makeActive")}
                      aria-pressed={isActive}
                      className={cn("flex h-5 w-5 items-center justify-center rounded-full border", isActive ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40")}
                    >
                      {isActive && <Check className="h-3 w-3" />}
                    </button>
                    <div className="min-w-0">
                      <div className="truncate font-medium">{nameOf(c.name)}</div>
                      {multi && isActive && <div className="text-xs text-primary">{t("account.circuits.active")}</div>}
                    </div>
                    <Button type="button" size="sm" variant="ghost" onClick={() => { setEditing(c.id); setDraft(c.name); }} aria-label={t("account.circuits.rename")}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
          {circuits.length === 0 && <li className="p-3 text-sm text-muted-foreground">{t("account.circuits.needsCloud")}</li>}
        </ul>
        <p className="text-xs text-muted-foreground">{multi ? t("account.circuits.help") : t("profile.circuitHelp")}</p>
        {adding ? (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void saveNew(); }}>
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={60} autoFocus
              aria-label={t("account.circuits.add")} placeholder={t("profile.circuitPlaceholder")} className="min-w-0 flex-1" />
            <Button type="submit" size="sm" disabled={busy || !newName.trim()}>{t("account.circuits.create")}</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setAdding(false)}>{t("common.cancel")}</Button>
          </form>
        ) : (
          <div className="space-y-1">
            <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => setAdding(true)} disabled={circuits.length === 0}>
              <Plus className="h-4 w-4 mr-1" /> {t("account.circuits.add")}
            </Button>
            <p className="text-xs text-muted-foreground">{t("account.circuits.addHelp")}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
