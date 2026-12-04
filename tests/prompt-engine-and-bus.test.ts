import { describe, it, expect } from "vitest";
import {
  extractTemplateVariables,
  renderPromptTemplate,
  runPromptBenchmark,
} from "@/lib/prompt-engine";
import { emitWorkspaceEvent, subscribeWorkspaceEvents } from "@/lib/event-bus";

describe("AI Prompt Studio Engine", () => {
  it("extracts unique {{variables}} and interpolates them cleanly", () => {
    const tpl = "Analyze {{company}} ({{seats}} seats) for {{company}} renewal.";
    expect(extractTemplateVariables(tpl)).toEqual(["company", "seats"]);
    expect(
      renderPromptTemplate(tpl, { company: "QuantumPay", seats: "200" })
    ).toBe("Analyze QuantumPay (200 seats) for QuantumPay renewal.");
  });

  it("benchmarks two models deterministically and selects a clear winner", () => {
    const res = runPromptBenchmark({
      systemPrompt: "Score enterprise lead urgency.",
      userTemplate: "Lead {{name}} at {{company}} requested {{seats}} seats.",
      variables: { name: "Elena", company: "Velox", seats: "150" },
      modelA: "zifon-ops-fast",
      modelB: "zifon-reasoner-pro",
      temperature: 0.3,
    });

    expect(res.latencyAMs).toBeLessThan(res.latencyBMs);
    expect(res.scoreA).toBeGreaterThan(80);
    expect(res.scoreB).toBeGreaterThan(80);
    expect([res.modelA, res.modelB]).toContain(res.winner);
    expect(res.renderedPrompt).toContain("Velox");
  });
});

describe("Workspace SSE Event Bus", () => {
  it("isolates real-time events strictly by workspaceId and unsubscribes cleanly", () => {
    const receivedA: string[] = [];
    const receivedB: string[] = [];

    const unsubA = subscribeWorkspaceEvents("ws_alpha", (ev) =>
      receivedA.push(ev.title)
    );
    const unsubB = subscribeWorkspaceEvents("ws_beta", (ev) =>
      receivedB.push(ev.title)
    );

    emitWorkspaceEvent("ws_alpha", {
      kind: "workflow",
      title: "Alpha Run",
      detail: "OK",
      status: "SUCCESS",
    });

    expect(receivedA).toEqual(["Alpha Run"]);
    expect(receivedB).toEqual([]);

    unsubA();
    emitWorkspaceEvent("ws_alpha", {
      kind: "workflow",
      title: "After Unsub",
      detail: "OK",
      status: "SUCCESS",
    });
    expect(receivedA).toEqual(["Alpha Run"]);
    unsubB();
  });
});
