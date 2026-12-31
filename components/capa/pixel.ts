/** Avisa o Pixel da Meta, se ele carregou (bloqueador de anúncio e recusa de cookies impedem). */
export function track(event: string, data?: Record<string, unknown>, eventID?: string) {
  const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
  fbq?.("track", event, data, eventID ? { eventID } : undefined);
}
