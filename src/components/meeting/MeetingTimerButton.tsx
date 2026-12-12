// Botão ⏱ no topo do Início (ao lado de Recados). Só pede para abrir: a tela das reuniões e a
// boia do tempo moram no MeetingFloatHost (moldura do app), então continuam ao trocar de tela.
import { Timer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { openMeetings } from "@/lib/meeting/meeting-float";

export default function MeetingTimerButton(_props: { userId: string }) {
  const { t } = useTranslation();
  const label = t("meeting.open", { defaultValue: "Controle de tempo da reunião" });
  return (
    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-full" aria-label={label} title={label} onClick={openMeetings}>
      <Timer className="h-4 w-4" />
    </Button>
  );
}
