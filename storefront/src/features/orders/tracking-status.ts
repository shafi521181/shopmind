export type RecordedEvent = {
  label: string;
  at?: string | null;
};

export function safeTrackingUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/** Shows only statuses and events the API recorded. Earlier steps are not marked complete. */
export function recordedTrackingEvents(input: {
  timeline?: Array<{ field?: string; to?: string; note?: string | null; changed_at?: string | null }>;
  shipments?: Array<{
    events?: Array<{ status_code?: string; description?: string; occurred_at?: string | null }>;
    tracking_events?: Array<{ status_code?: string; description?: string; occurred_at?: string | null }>;
  }>;
}): RecordedEvent[] {
  const history = (input.timeline ?? [])
    .filter((event) => event.to || event.note)
    .map((event) => ({
      label: [event.field, event.to].filter(Boolean).join(": ") || event.note || "Update",
      at: event.changed_at,
    }));

  const shipmentEvents = (input.shipments ?? []).flatMap((shipment) => {
    const events = shipment.events ?? shipment.tracking_events ?? [];
    return events
      .filter((event) => event.status_code || event.description)
      .map((event) => ({
        label: event.description || event.status_code || "Tracking update",
        at: event.occurred_at,
      }));
  });

  return [...history, ...shipmentEvents];
}
