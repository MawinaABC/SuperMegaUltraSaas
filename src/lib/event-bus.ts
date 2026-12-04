import { EventEmitter } from "events";

export interface WorkspaceLiveEvent {
  id: string;
  kind: "workflow" | "webhook" | "audit" | "metric" | "lead" | "prompt";
  title: string;
  detail: string;
  status: string;
  timestamp: string;
}

const globalForBus = globalThis as unknown as {
  __zifonEventBus?: EventEmitter;
};

const bus = globalForBus.__zifonEventBus ?? new EventEmitter();
bus.setMaxListeners(100);
if (!globalForBus.__zifonEventBus) {
  globalForBus.__zifonEventBus = bus;
}

export function emitWorkspaceEvent(
  workspaceId: string,
  event: Omit<WorkspaceLiveEvent, "id" | "timestamp"> & {
    id?: string;
    timestamp?: string;
  }
) {
  const payload: WorkspaceLiveEvent = {
    id: event.id ?? `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    kind: event.kind,
    title: event.title,
    detail: event.detail,
    status: event.status,
    timestamp: event.timestamp ?? new Date().toISOString(),
  };
  bus.emit(`ws:${workspaceId}`, payload);
  return payload;
}

export function subscribeWorkspaceEvents(
  workspaceId: string,
  listener: (event: WorkspaceLiveEvent) => void
): () => void {
  const channel = `ws:${workspaceId}`;
  bus.on(channel, listener);
  return () => {
    bus.off(channel, listener);
  };
}
