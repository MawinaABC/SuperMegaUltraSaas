import { NextResponse } from "next/server";

export async function GET() {
  const spec = {
    openapi: "3.1.0",
    info: {
      title: "Zifon AI Operations Platform API",
      version: "1.4.0",
      description:
        "Enterprise REST API for orchestrating visual AI workflows, querying predictive telemetry, scoring leads, evaluating progressive feature flags, and ingesting live webhooks.",
      contact: {
        name: "Zifon Developer Platform",
        email: "developers@zifon.ai",
      },
    },
    servers: [
      { url: "http://localhost:3000", description: "Local Development / Self-Hosted" },
      { url: "https://api.zifon.ai", description: "Zifon Cloud Production" },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "zfn_live_*",
          description:
            "Scoped SHA-256 workspace API key generated in /app/security (prefix zfn_live_).",
        },
      },
      schemas: {
        HealthResponse: {
          type: "object",
          properties: {
            status: { type: "string", example: "ok" },
            dbLatencyMs: { type: "number", example: 3 },
            uptimeSeconds: { type: "number", example: 8421 },
            timestamp: { type: "string", format: "date-time" },
          },
        },
        WorkflowSummary: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            status: { type: "string", enum: ["ACTIVE", "PAUSED", "DRAFT"] },
            runCount: { type: "integer" },
            successRate: { type: "number" },
            avgDurationMs: { type: "integer" },
          },
        },
        FlagEvalRequest: {
          type: "object",
          required: ["flagKey", "userId"],
          properties: {
            flagKey: { type: "string", example: "ai-autonomous-remediation" },
            userId: { type: "string", example: "usr_enterprise_42" },
            attributes: {
              type: "object",
              additionalProperties: true,
              example: { plan: "BUSINESS", region: "EU-WEST" },
            },
          },
        },
      },
    },
    paths: {
      "/api/health": {
        get: {
          summary: "Platform & database health probe",
          tags: ["System"],
          responses: {
            "200": {
              description: "Healthy operational status with SQLite latency",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/HealthResponse" },
                },
              },
            },
          },
        },
      },
      "/api/v1/workflows": {
        get: {
          summary: "List workspace workflows",
          tags: ["Workflows"],
          security: [{ BearerAuth: [] }],
          responses: {
            "200": {
              description: "Workspace workflows list",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      workflows: {
                        type: "array",
                        items: { $ref: "#/components/schemas/WorkflowSummary" },
                      },
                    },
                  },
                },
              },
            },
            "401": { description: "Missing or invalid Bearer API key" },
          },
        },
      },
      "/api/v1/workflows/{id}/run": {
        post: {
          summary: "Trigger topological DAG workflow execution",
          tags: ["Workflows"],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    payload: { type: "object", additionalProperties: true },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Executed run trace with step-by-step latency" },
            "401": { description: "Unauthorized" },
            "404": { description: "Workflow not found" },
          },
        },
      },
      "/api/v1/metrics": {
        get: {
          summary: "Query operational telemetry time-series",
          tags: ["Analytics"],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: "days",
              in: "query",
              schema: { type: "integer", default: 30, minimum: 1, maximum: 90 },
            },
          ],
          responses: {
            "200": { description: "Operational metrics and KPIs" },
          },
        },
      },
      "/api/v1/leads": {
        get: {
          summary: "List AI-scored CRM leads",
          tags: ["CRM"],
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "Leads list ordered by AI ICP score" },
          },
        },
        post: {
          summary: "Create & auto-score a new inbound lead",
          tags: ["CRM"],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name", "email", "company"],
                  properties: {
                    name: { type: "string" },
                    email: { type: "string", format: "email" },
                    company: { type: "string" },
                    role: { type: "string" },
                    valueUsd: { type: "number" },
                  },
                },
              },
            },
          },
          responses: {
            "201": { description: "Lead created and scored by neural ICP engine" },
          },
        },
      },
      "/api/v1/flags/evaluate": {
        post: {
          summary: "Evaluate progressive rollout feature flag (FNV-1a deterministic)",
          tags: ["Feature Flags"],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/FlagEvalRequest" },
              },
            },
          },
          responses: {
            "200": { description: "Deterministic boolean flag decision with bucket and reason" },
          },
        },
      },
      "/api/v1/router/complete": {
        post: {
          summary: "Execute weighted / failover AI Model Router gateway completion",
          tags: ["AI Model Router"],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["prompt"],
                  properties: {
                    routeSlug: { type: "string", example: "prod-chat-router" },
                    prompt: { type: "string", example: "Summarize Q4 pipeline health" },
                    simulatePrimaryOutage: { type: "boolean", default: false },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Routed model completion with failover status, latency, and USD cost" },
          },
        },
      },
      "/api/webhooks/{token}": {
        post: {
          summary: "Ingest real-time third-party webhook & auto-trigger linked workflow",
          tags: ["Webhooks"],
          parameters: [
            {
              name: "token",
              in: "path",
              required: true,
              schema: { type: "string", example: "whk_zifon_leads_live_01" },
            },
          ],
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  additionalProperties: true,
                  example: { event: "lead.created", company: "Acme AI", value: 45000 },
                },
              },
            },
          },
          responses: {
            "200": { description: "Webhook accepted, logged, and bound workflow triggered" },
          },
        },
      },
    },
  };

  return NextResponse.json(spec, {
    headers: {
      "Cache-Control": "public, max-age=60",
    },
  });
}
