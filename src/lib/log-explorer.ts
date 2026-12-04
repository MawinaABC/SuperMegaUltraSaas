export type LogStream = "WORKFLOW" | "GUARDRAIL" | "WEBHOOK" | "AUDIT" | "FINOPS";
export type LogSeverity = "INFO" | "WARN" | "ERROR";

export interface UnifiedLogEntry {
  id: string;
  timestamp: string;
  stream: LogStream;
  severity: LogSeverity;
  title: string;
  summary: string;
  actor: string;
  latencyMs: number | null;
  traceId: string;
  metadata: Record<string, unknown>;
}

export interface LogFilterOptions {
  query?: string;
  stream?: string;
  severity?: string;
  limit?: number;
}

export interface FilteredLogResult {
  entries: UnifiedLogEntry[];
  totalMatched: number;
  facets: {
    byStream: Record<string, number>;
    bySeverity: Record<string, number>;
  };
}

export function filterUnifiedLogs(
  entries: UnifiedLogEntry[],
  filters: LogFilterOptions = {}
): FilteredLogResult {
  const q = (filters.query ?? "").trim().toLowerCase();
  const streamFilter = (filters.stream ?? "ALL").toUpperCase();
  const severityFilter = (filters.severity ?? "ALL").toUpperCase();
  const limit = Math.min(200, Math.max(1, filters.limit ?? 100));

  // First apply query search to compute accurate facet counts across streams/severities
  const queryMatched = q
    ? entries.filter((entry) => {
        const haystack = [
          entry.title,
          entry.summary,
          entry.actor,
          entry.traceId,
          entry.stream,
          entry.severity,
          JSON.stringify(entry.metadata),
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      })
    : entries;

  const byStream: Record<string, number> = {
    ALL: queryMatched.length,
    WORKFLOW: 0,
    GUARDRAIL: 0,
    WEBHOOK: 0,
    AUDIT: 0,
    FINOPS: 0,
  };
  const bySeverity: Record<string, number> = {
    ALL: queryMatched.length,
    INFO: 0,
    WARN: 0,
    ERROR: 0,
  };

  for (const e of queryMatched) {
    byStream[e.stream] = (byStream[e.stream] ?? 0) + 1;
    bySeverity[e.severity] = (bySeverity[e.severity] ?? 0) + 1;
  }

  const finalFiltered = queryMatched.filter((e) => {
    if (streamFilter !== "ALL" && e.stream !== streamFilter) return false;
    if (severityFilter !== "ALL" && e.severity !== severityFilter) return false;
    return true;
  });

  return {
    entries: finalFiltered.slice(0, limit),
    totalMatched: finalFiltered.length,
    facets: { byStream, bySeverity },
  };
}

export function exportLogsAsNdjson(entries: UnifiedLogEntry[]): string {
  return entries.map((e) => JSON.stringify(e)).join("\n");
}
