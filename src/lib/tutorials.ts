// Playlist pública (não listada) de vídeos tutoriais do Visita SC.
export const TUTORIALS_URL = "https://www.youtube.com/playlist?list=PLDZHSUoC8A3g";


/** Public announcement, updated with the site; null shows no notice. */
export const LATEST_TUTORIAL: TutorialVideo | null = {
  // A new id makes the notice appear again for everyone who dismissed the previous one.
  id: "IwYSaH_fRB4",
  title: "Visão Geral — Analisador de Congregações",
  description: "",
  url: "https://youtu.be/IwYSaH_fRB4",
  publishedAt: "2027-01-02T00:00:00Z",
};

export type TutorialVideo = { id: string; title: string; description: string; url: string; publishedAt: string };

export function normalizeTutorial(raw: unknown): TutorialVideo | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const text = (key: string, max: number) => typeof r[key] === "string" ? (r[key] as string).trim().slice(0, max) : "";
  const id = text("id", 100), title = text("title", 120), url = text("url", 500), publishedAt = text("publishedAt", 40);
  if (!id || !title || !publishedAt || !Number.isFinite(Date.parse(publishedAt))) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || u.username || u.password || !["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(u.hostname)) return null;
    return { id, title, url, publishedAt, description: text("description", 240) };
  } catch { return null; }
}

export function shouldShowTutorial(video: TutorialVideo | null, prefs: { videos: boolean; tutorialSeen: string }, role: string | null): boolean {
  return role === "superintendent" && prefs.videos && !!video && prefs.tutorialSeen !== video.id && Date.parse(video.publishedAt) <= Date.now();
}
