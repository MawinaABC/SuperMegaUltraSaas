# Zifon — AI Operations, Visual Workflow Automation & Predictive Analytics SaaS

> **Enhance Productivity with Smart AI Solutions.** A full-stack, multi-tenant, production-grade AI SaaS platform featuring a pixel-faithful obsidian marketing site, dual-theme workspace (Crisp Light + Obsidian Dark), visual `@xyflow/react` DAG workflow builder with a real server-side execution engine, OLS 95% confidence-banded forecasting, live database tool-calling AI Copilot, AI-scored CRM, live webhook receiver, scoped SHA-256 Public REST API v1, and immutable compliance audit logs.

---

## Key Capabilities

| Module | Route | Highlights |
| --- | --- | --- |
| **Marketing & Docs Site** | `/`, `/about`, `/features`, `/pricing`, `/integrations`, `/blog`, `/changelog`, `/contact`, `/docs` | 12-section dark obsidian landing page with interactive live Hero dashboard preview, 5-card animated bento grid, interactive ROI calculator, searchable 18+ integrations catalog, and DB-backed blog & newsletter. |
| **Auth & Multi-Tenancy** | `/login`, `/signup`, `/onboarding` | Real bcrypt + HS256 HttpOnly JWT sessions, 1-click Enterprise Demo Workspace login, multi-workspace switcher, and guided 3-step onboarding. |
| **Command Center Dashboard** | `/app` | Live KPI aggregations, `7D / 30D / 90D` Recharts telemetry with CSV export, customizable presets (`Executive` / `SRE Ops` / `RevOps`), **Real-Time SSE Event Bus** (`SSE Live`), Public Live Share Links (`/share/[token]`), Live Traffic Simulator, `Cmd+K` Command Palette, and `?` Keyboard Shortcuts. |
| **Visual AI Workflow Studio** | `/app/workflows`, `/app/workflows/[id]` | Drag-and-drop `@xyflow/react` node graph editor (15 Trigger, AI, RAG, Logic & Action nodes), Natural-Language-to-DAG synthesizer, 6 one-click templates, topological DAG execution engine, **Execution Latency Flamegraph**, **Chaos & Load Stress Lab (P50/P95/P99 histograms)**, **Version Snapshots + Visual Structural Diff + 1-Click Rollback**, and **GitOps JSON Import/Export**. |
| **1-Click Solution Blueprints** | `/app/marketplace` | Curated catalog of 6 production multi-module AI bundles that atomically deploy a **Workflow + Prompt Template + Golden Eval Dataset + Feature Flag** in 1 click. |
| **Autonomous AI Agents (HITL)** | `/app/agents` | Deploy multi-step autonomous agents (`RevOps Deal Closer`, `SRE Guardian`, `CFO Intelligence`, `SOC 2 Auditor`) with 4-step live reasoning traces and **Human-in-the-Loop (Approve & Execute / Reject)** governance. |
| **Multi-Agent Swarm Studio** | `/app/swarm` | 5-agent collaborative handoff studio (`HIERARCHICAL`, `CONSENSUS`, `SEQUENTIAL`) with live inter-agent message bus transcript, Guardrail PII auditing, and executive brief synthesis. |
| **Knowledge Base & RAG Studio** | `/app/knowledge` | Zero-dependency TF-IDF + Cosine Similarity semantic chunking & retrieval engine powering grounded citations inside AI Copilot & Workflow RAG nodes. |
| **AI Prompt Studio & Benchmarker** | `/app/prompts` | Versioned system/user prompt IDE with live `{{variable}}` extraction and a side-by-side **A/B Model Benchmark Arena**. |
| **AI Model Router Gateway** | `/app/router`, `/api/v1/router/complete` | Weighted, latency-first, cost-first & failover LLM gateway with interactive per-model circuit breakers, automatic fallback, and a live Outage Failover Simulator. |
| **AI Evals & Regression Suite** | `/app/evals` | Golden assertion datasets, multi-model accuracy + latency SLA rubric scoring, and automated `IMPROVED / PASS / REGRESSION` CI promotion gates. |
| **Predictive Analytics Studio** | `/app/analytics` | OLS linear trend + seasonal forecasting with 95% confidence cones, interactive What-If ROI Simulator, cohort retention heatmap, conversion funnel, and 1-click Anomaly Auto-Remediation. |
| **Natural Language AI Copilot** | `/app/assistant` | Multi-thread workspace AI agent with live Prisma DB tool-calling (`/audit`, `/forecast`, `/leads`, `/create-workflow`), inline KPI/table widgets, and direct workflow deployment from chat. |
| **AI Lead & Operations CRM** | `/app/leads` | Kanban board + searchable table views, explainable 0–100 neural ICP lead scoring, slide-over activity drawer, and CSV export. |
| **AI Guardrails & PII Firewall** | `/app/guardrails` | Real-time PII auto-redaction (`EMAIL`, `CARD`, `SSN`, `PHONE`), secret leak blocker, prompt-injection shield wired live into AI Copilot, plus an interactive Red-Team Simulator. |
| **Feature Flags & Rollouts** | `/app/flags`, `/api/v1/flags/evaluate` | Deterministic FNV-1a consistent hashing rollouts (`0–100%`), targeting rules (`plan`, `email`, `region`), instant kill switches, and a public Bearer SDK evaluation endpoint. |
| **AI FinOps Observatory** | `/app/finops` | 30-day LLM token & USD cost attribution by model and surface, semantic cache savings tracker, monthly budget cap guards, and a **1-Click AI Cost Optimizer**. |
| **Live Status & Incidents** | `/app/status`, `/share/[token]` | Incident and maintenance window manager wired live into public executive status pages with dynamic operational status pills and real-time timelines. |
| **Scheduled Cron Jobs Monitor** | `/app/schedules` | Manage 5-field UTC cron pipelines with exact next-5-runs preview timelines, inline cron editing, pause/resume controls, and 1-click live execution. |
| **Unified Live Log Explorer** | `/app/logs` | Full-text and facet search across Workflow Runs, Guardrails, Webhooks, FinOps LLM traces, and Audit Logs with inline Distributed Trace JSON inspection and NDJSON export. |
| **Custom SLA & Alert Routing** | `/app/alerts` | Real-time threshold & cooldown alert engine evaluating live FinOps burn, DLQ spikes, latency SLAs, and eval gates with Slack, PagerDuty, Email & Webhook routing. |
| **API Rate Limits & Quotas** | `/app/ratelimits` | Live Token-Bucket rate limiter wired into Public REST API v1 (`HTTP 429` + `Retry-After`) with an interactive API Burst & Throttling Simulator. |
| **AES-256-GCM Secrets Vault** | `/app/vault` | Authenticated AES-256-GCM encryption at rest with per-secret 96-bit IV + 128-bit auth tags, `PRODUCTION/STAGING/DEVELOPMENT` scopes, audited Reveal, and 1-click rotation. |
| **Live Compliance Evidence Center** | `/app/compliance` | Automated live SQLite posture scanner across **SOC 2 Type II**, **ISO 27001**, **GDPR**, and **HIPAA** (12 controls) with Auditor Evidence JSON & PDF export. |
| **Data Governance & GDPR** | `/app/governance` | Configurable table retention horizons, cryptographic **GDPR Article 17 Right-to-Erasure** with SHA-256 receipts, and portable SHA-256 verified workspace JSON backups. |
| **Integrations, Webhooks & DLQ** | `/app/integrations`, `/api/webhooks/[token]` | 18+ enterprise connectors, live incoming webhooks triggering workflows, plus **Outbound HMAC-SHA256 Signed Webhooks** with **Dead-Letter Queue (DLQ) 1-Click Replay**. |
| **Zero-Trust Security & OpenAPI** | `/app/security`, `/docs`, `/api/openapi.json` | Reveal-once `zfn_live_*` scoped SHA-256 API keys, **RFC-6238 TOTP 2FA**, **SAML 2.0 Enterprise SSO + SP Metadata XML**, machine-readable **OpenAPI 3.1 Spec**, interactive Try-It Live docs playground, and immutable Audit Log. |
| **Reports, Team & Billing** | `/app/reports`, `/app/team`, `/app/billing`, `/app/settings` | Live executive report snapshots (JSON & Print/PDF), RBAC team invites & role management, plan upgrades with usage meters & printable invoice receipts, and Light/Dark theme persistence. |

---

## Architecture Overview

```mermaid
flowchart LR
  User["Browser / API Client"] --> Next["Next.js 15 App Router"]
  Next --> Auth["HS256 JWT + SHA-256 Bearer v1"]
  Next --> Engine["Topological DAG Workflow Engine"]
  Next --> Forecast["OLS 95% CI Forecasting Engine"]
  Next --> Copilot["Workspace Tool-Calling AI Copilot"]
  Engine --> Prisma["Prisma 6 ORM (50 Models)"]
  Forecast --> Prisma
  Copilot --> Prisma
  Prisma --> DB[("SQLite / PostgreSQL")]
```

---

## Quick Start (Zero External Dependencies)

```bash
# 1. Install dependencies
pnpm install

# 2. Copy environment config (already pre-configured for local SQLite)
cp .env.example .env

# 3. Push Prisma schema and seed realistic enterprise demo data
npm run db:setup

# 4. Run development server
npm run dev
```

Open **http://localhost:3000** — or click **Launch Live Demo** / sign in at **http://localhost:3000/login** with:

- **Email**: `demo@zifon.ai`
- **Password**: `ZifonDemo2026!`

---

## Testing & Verification

```bash
# Run full Vitest automated test suite (105 tests across 27 suites)
npm run test

# Strict TypeScript verification
npx tsc --noEmit

# Full production build
npm run build
```

---

## Public REST API v1 & Live Webhooks

Generate a scoped Bearer API key inside **Security & API** (`/app/security`):

```bash
# List workspace workflows
curl -X GET "http://localhost:3000/api/v1/workflows" \
  -H "Authorization: Bearer zfn_live_YOUR_KEY"

# Trigger an incoming webhook bound to a workflow
curl -X POST "http://localhost:3000/api/webhooks/whk_zifon_leads_live_01" \
  -H "Content-Type: application/json" \
  -d '{"event": "lead.created", "company": "Acme Corp", "seats": 150}'
```

---

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript 5
- **Styling**: Tailwind CSS v4, Framer Motion, Lucide Icons
- **Database**: Prisma 6 ORM with SQLite (drop-in PostgreSQL ready)
- **Visualization & Graph**: Recharts, React Flow (`@xyflow/react`)
- **Security**: `bcryptjs`, `jose` (HS256 JWT), Node `crypto` (SHA-256 API keys), Zod
- **Testing**: Vitest 3
