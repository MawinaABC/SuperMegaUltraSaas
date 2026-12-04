import { NextRequest } from "next/server";
import { requireWorkspaceContext } from "@/lib/auth";
import { subscribeWorkspaceEvents } from "@/lib/event-bus";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ctx = await requireWorkspaceContext();
  if (!ctx) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          // stream already closed
        }
      };

      send("connected", {
        workspaceId: ctx.workspace.id,
        workspaceName: ctx.workspace.name,
        connectedAt: new Date().toISOString(),
      });

      const unsubscribe = subscribeWorkspaceEvents(ctx.workspace.id, (ev) => {
        send("workspace_event", ev);
      });

      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping ${Date.now()}\n\n`));
        } catch {
          clearInterval(keepAlive);
        }
      }, 15000);

      req.signal.addEventListener("abort", () => {
        clearInterval(keepAlive);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
