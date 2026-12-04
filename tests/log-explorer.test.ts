import { describe, it, expect } from "vitest";
import {
  filterUnifiedLogs,
  exportLogsAsNdjson,
  type UnifiedLogEntry,
} from "../src/lib/log-explorer";

const SAMPLE_LOGS: UnifiedLogEntry[] = [
  {
    id: "1",
    timestamp: "2026-12-04T10:00:00Z",
    stream: "WORKFLOW",
    severity: "INFO",
    title: "Workflow Run: Lead Scoring",
    summary: "Status SUCCESS · 420 tokens",
    actor: "demo@zifon.ai",
    latencyMs: 280,
    traceId: "trc_wf_001",
    metadata: { workflowId: "wf_1" },
  },
  {
    id: "2",
    timestamp: "2026-12-04T10:01:00Z",
    stream: "GUARDRAIL",
    severity: "ERROR",
    title: "Firewall BLOCKED (copilot)",
    summary: "Prompt injection attempt blocked",
    actor: "copilot",
    latencyMs: 12,
    traceId: "trc_gr_002",
    metadata: { riskScore: 95 },
  },
  {
    id: "3",
    timestamp: "2026-12-04T10:02:00Z",
    stream: "FINOPS",
    severity: "WARN",
    title: "LLM Trace: claude-3.7-sonnet",
    summary: "High cost burst $42.10",
    actor: "AGENT",
    latencyMs: 390,
    traceId: "trc_fn_003",
    metadata: { model: "claude-3.7-sonnet", costUsd: 42.1 },
  },
];

describe("Unified Live Log Explorer Engine", () => {
  it("performs full-text search across title, traceId, and metadata", () => {
    const byTrace = filterUnifiedLogs(SAMPLE_LOGS, { query: "trc_gr_002" });
    expect(byTrace.entries.length).toBe(1);
    expect(byTrace.entries[0].stream).toBe("GUARDRAIL");

    const byMeta = filterUnifiedLogs(SAMPLE_LOGS, { query: "claude-3.7-sonnet" });
    expect(byMeta.entries.length).toBe(1);
    expect(byMeta.entries[0].stream).toBe("FINOPS");
  });

  it("filters cleanly by stream facet", () => {
    const res = filterUnifiedLogs(SAMPLE_LOGS, { stream: "WORKFLOW" });
    expect(res.entries.length).toBe(1);
    expect(res.entries[0].id).toBe("1");
  });

  it("filters cleanly by severity level", () => {
    const res = filterUnifiedLogs(SAMPLE_LOGS, { severity: "ERROR" });
    expect(res.entries.length).toBe(1);
    expect(res.entries[0].severity).toBe("ERROR");
  });

  it("computes accurate stream and severity facet counts", () => {
    const res = filterUnifiedLogs(SAMPLE_LOGS, {});
    expect(res.facets.byStream.ALL).toBe(3);
    expect(res.facets.byStream.WORKFLOW).toBe(1);
    expect(res.facets.byStream.GUARDRAIL).toBe(1);
    expect(res.facets.byStream.FINOPS).toBe(1);
    expect(res.facets.bySeverity.WARN).toBe(1);
    expect(res.facets.bySeverity.ERROR).toBe(1);
  });

  it("exports valid line-delimited NDJSON records", () => {
    const ndjson = exportLogsAsNdjson(SAMPLE_LOGS);
    const lines = ndjson.split("\n");
    expect(lines.length).toBe(3);
    const parsed = lines.map((line) => JSON.parse(line));
    expect(parsed[0].traceId).toBe("trc_wf_001");
    expect(parsed[2].stream).toBe("FINOPS");
  });
});
