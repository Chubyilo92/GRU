/**
 * GIF adapter (Klipy, through our own Edge Function; the key never ships in the app).
 * Version and last checked: Klipy developer docs, 14 Dec 2026. Search is forced to rating pg (a config value).
 * Chat must never depend on GIFs (TECH-COMPLIANCE "GIF provider and fallback").
 */
export interface GifResult {
  id: string;
  previewUrl: string;
}

export interface GifsAdapter {
  search(query: string): Promise<GifResult[]>;
}
