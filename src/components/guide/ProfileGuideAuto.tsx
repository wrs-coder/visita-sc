// Quem já tinha conta da comissão e atualiza o app: uma vez por aparelho, ao abrir o Início,
// o acesso guiado leva direto ao que falta no Meu Perfil (nome completo ou e-mail pessoal).
// Cadastro completo = não abre. Só lê o perfil já carregado; nada é gravado aqui.
import { useEffect } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { autoGuideChecked, guideStep, markAutoGuideChecked, profileGuideEntry, startAutoGuide } from "@/lib/first-run";

export function ProfileGuideAuto() {
  const { loading, user, role, profile } = useAuth();
  const { pathname } = useLocation();
  const nav = useNavigate();
  useEffect(() => {
    if (loading || !user || role !== "elder" || !profile || pathname !== "/dashboard") return;
    if (autoGuideChecked()) return;
    markAutoGuideChecked();
    if (guideStep() !== null) return; // conta nova: o guia completo já está em andamento
    const step = profileGuideEntry(profile.full_name, [user.email, profile.email]);
    if (step === null) return;
    startAutoGuide(step);
    void nav({ to: "/perfil" });
  }, [loading, user, role, profile, pathname, nav]);
  return null;
}
