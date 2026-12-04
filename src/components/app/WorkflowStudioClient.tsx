"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowLeft,
  Save,
  Play,
  Sparkles,
  Zap,
  GitBranch,
  Send,
  Trash2,
  CheckCircle2,
  Clock,
  Activity,
  Plus,
  RotateCcw,
  History,
  Download,
  Upload,
  Gauge,
  AlertTriangle,
} from "lucide-react";
import { computeGraphDiff } from "@/lib/workflow-diff";
import type { StressBenchmarkReport } from "@/lib/stress-engine";

interface ZifonNodeData extends Record<string, unknown> {
  label: string;
  nodeType: string;
  category: string;
  config?: Record<string, unknown>;
  execState?: "idle" | "running" | "success" | "failed";
}

type ZifonFlowNode = Node<ZifonNodeData, "zifonNode">;

function ZifonCustomNode({ data, selected }: NodeProps<ZifonFlowNode>) {
  const cat = data.category || "action";
  const accent =
    cat === "trigger"
      ? "border-l-emerald-500"
      : cat === "ai"
      ? "border-l-[#6d66f5]"
      : cat === "logic"
      ? "border-l-amber-500"
      : "border-l-sky-500";

  const badgeBg =
    cat === "trigger"
      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
      : cat === "ai"
      ? "bg-[#635bff]/15 text-[#5b4ce6] dark:text-[#b8b6ff]"
      : cat === "logic"
      ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
      : "bg-sky-500/15 text-sky-600 dark:text-sky-300";

  const execRing =
    data.execState === "running"
      ? "ring-2 ring-[#7c74ff] shadow-[0_0_24px_rgba(124,116,255,0.65)]"
      : data.execState === "success"
      ? "ring-2 ring-emerald-500 shadow-[0_0_18px_rgba(16,185,129,0.4)]"
      : selected
      ? "ring-2 ring-[#635bff]"
      : "";

  return (
    <div
      className={`min-w-[205px] rounded-xl border border-slate-200 dark:border-white/15 border-l-4 ${accent} bg-white dark:bg-[#0e1022] px-3.5 py-3 shadow-md transition ${execRing}`}
    >
      <Handle type="target" position={Position.Left} className="!h-3 !w-3 !bg-[#6d66f5]" />
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${badgeBg}`}>
          {cat}
        </span>
        {data.execState === "success" && (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
        )}
      </div>
      <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
        {data.label}
      </div>
      <div className="mt-1 text-[10px] font-mono text-slate-400">
        {data.nodeType}
      </div>
      <Handle type="source" position={Position.Right} className="!h-3 !w-3 !bg-[#6d66f5]" />
    </div>
  );
}

const NODE_PALETTE = [
  { group: "Triggers", category: "trigger", icon: Zap, items: [
    { label: "Webhook Trigger", nodeType: "trigger_webhook" },
    { label: "Schedule Cron", nodeType: "trigger_schedule" },
    { label: "New Inbound Lead", nodeType: "trigger_lead" },
    { label: "Metric Threshold", nodeType: "trigger_threshold" },
  ]},
  { group: "AI Intelligence", category: "ai", icon: Sparkles, items: [
    { label: "Neural ICP Scorer", nodeType: "ai_scorer" },
    { label: "LLM Intent Classifier", nodeType: "ai_classifier" },
    { label: "Sentiment Analyzer", nodeType: "ai_sentiment" },
    { label: "RAG Knowledge Lookup", nodeType: "ai_rag_lookup" },
    { label: "Executive Summarizer", nodeType: "ai_summarizer" },
  ]},
  { group: "Logic", category: "logic", icon: GitBranch, items: [
    { label: "If/Else Branch", nodeType: "logic_branch" },
    { label: "Transform JSON", nodeType: "logic_transform" },
  ]},
  { group: "Actions", category: "action", icon: Send, items: [
    { label: "Slack Notification", nodeType: "action_slack" },
    { label: "Send Email", nodeType: "action_email" },
    { label: "HTTP Request", nodeType: "action_http" },
    { label: "Update CRM Deal", nodeType: "action_crm" },
  ]},
];

interface RunStepRecord {
  id: string;
  nodeId: string;
  nodeLabel: string;
  nodeType: string;
  status: string;
  outputJson: string;
  durationMs: number;
}

interface RunRecord {
  id: string;
  status: string;
  triggeredBy: string;
  durationMs: number;
  tokensUsed: number;
  startedAt: string;
  steps: RunStepRecord[];
}

interface WorkflowDetail {
  id: string;
  name: string;
  description: string;
  status: string;
  version: number;
  nodesJson: string;
  edgesJson: string;
  runs: RunRecord[];
}

interface SnapshotRecord {
  id: string;
  version: number;
  label: string;
  nodesJson: string;
  edgesJson: string;
  createdAt: string;
}

export function WorkflowStudioClient({ workflowId }: { workflowId: string }) {
  const [workflow, setWorkflow] = useState<WorkflowDetail | null>(null);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [nodes, setNodes, onNodesChange] = useNodesState<ZifonFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<
    "config" | "trace" | "history" | "versions" | "stress"
  >("trace");
  const [snapshots, setSnapshots] = useState<SnapshotRecord[]>([]);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [stressIterations, setStressIterations] = useState<number>(25);
  const [stressChaosPct, setStressChaosPct] = useState<number>(5);
  const [stressRunning, setStressRunning] = useState(false);
  const [stressReport, setStressReport] = useState<StressBenchmarkReport | null>(null);
  const [testPayload, setTestPayload] = useState(
    JSON.stringify({ event: "lead.created", company: "QuantumPay", seats: 145 }, null, 2)
  );
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [activeRun, setActiveRun] = useState<RunRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const nodeTypes = useMemo(() => ({ zifonNode: ZifonCustomNode }), []);

  const loadWorkflow = useCallback(async () => {
    const res = await fetch(`/api/workflows/${workflowId}`);
    if (res.ok) {
      const json = await res.json();
      const wf: WorkflowDetail = json.workflow;
      setWorkflow(wf);
      setName(wf.name);
      setStatus(wf.status);
      try {
        setNodes(JSON.parse(wf.nodesJson));
        setEdges(JSON.parse(wf.edgesJson));
      } catch {
        setNodes([]);
        setEdges([]);
      }
      if (wf.runs[0]) setActiveRun(wf.runs[0]);
    }
  }, [workflowId, setNodes, setEdges]);

  const loadSnapshots = useCallback(async () => {
    const res = await fetch(`/api/workflows/${workflowId}/snapshots`);
    if (res.ok) {
      const json = await res.json();
      setSnapshots(json.snapshots);
    }
  }, [workflowId]);

  useEffect(() => {
    loadWorkflow();
    loadSnapshots();
  }, [loadWorkflow, loadSnapshots]);

  async function restoreSnapshot(snapshotId: string) {
    setRestoringId(snapshotId);
    try {
      const res = await fetch(
        `/api/workflows/${workflowId}/snapshots/${snapshotId}/restore`,
        { method: "POST" }
      );
      if (res.ok) {
        notify("Restored workflow version snapshot!");
        await loadWorkflow();
        await loadSnapshots();
      }
    } finally {
      setRestoringId(null);
    }
  }

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            animated: true,
            style: { stroke: "#6D66F5", strokeWidth: 2 },
          },
          eds
        )
      );
    },
    [setEdges]
  );

  function addNode(label: string, nodeType: string, category: string) {
    const id = `n_${Date.now().toString(36)}`;
    const x = 120 + (nodes.length % 4) * 250;
    const y = 90 + Math.floor(nodes.length / 4) * 140;
    const newNode: ZifonFlowNode = {
      id,
      type: "zifonNode",
      position: { x, y },
      data: { label, nodeType, category, config: {} },
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(id);
    setInspectorTab("config");
  }

  function deleteSelectedNode() {
    if (!selectedNodeId) return;
    setNodes((nds) => nds.filter((n) => n.id !== selectedNodeId));
    setEdges((eds) =>
      eds.filter((e) => e.source !== selectedNodeId && e.target !== selectedNodeId)
    );
    setSelectedNodeId(null);
  }

  async function saveGraph() {
    setSaving(true);
    try {
      const cleanNodes = nodes.map((n) => ({
        ...n,
        data: { ...n.data, execState: undefined },
      }));
      const res = await fetch(`/api/workflows/${workflowId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          status,
          nodesJson: JSON.stringify(cleanNodes),
          edgesJson: JSON.stringify(edges),
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setWorkflow((prev) => (prev ? { ...prev, version: json.workflow.version } : prev));
        notify(`Saved graph (v${json.workflow.version})`);
        loadSnapshots();
      }
    } finally {
      setSaving(false);
    }
  }

  async function runWorkflowLive() {
    setRunning(true);
    setInspectorTab("trace");
    let parsedPayload: Record<string, unknown> = {};
    try {
      parsedPayload = JSON.parse(testPayload);
    } catch {
      parsedPayload = { raw: testPayload };
    }

    // Save current graph first so edits are executed
    await saveGraph();

    const res = await fetch(`/api/workflows/${workflowId}/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: parsedPayload }),
    });

    if (res.ok) {
      const json = await res.json();
      const run: RunRecord = json.run;
      setActiveRun(run);
      setWorkflow((prev) =>
        prev ? { ...prev, runs: [run, ...prev.runs] } : prev
      );

      // Animate nodes sequentially along trace
      for (const step of run.steps) {
        setNodes((nds) =>
          nds.map((n) =>
            n.id === step.nodeId
              ? { ...n, data: { ...n.data, execState: "running" } }
              : n
          )
        );
        await new Promise((r) => setTimeout(r, 220));
        setNodes((nds) =>
          nds.map((n) =>
            n.id === step.nodeId
              ? { ...n, data: { ...n.data, execState: "success" } }
              : n
          )
        );
      }
      notify(`Executed ${run.steps.length} steps in ${run.durationMs}ms`);
    }
    setRunning(false);
  }

  function exportWorkflowJson() {
    const cleanNodes = nodes.map((n) => ({
      ...n,
      data: { ...n.data, execState: undefined },
    }));
    const blob = new Blob(
      [JSON.stringify({ name, status, nodes: cleanNodes, edges }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.zifon-workflow.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported GitOps workflow JSON!");
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
          setNodes(parsed.nodes);
          setEdges(parsed.edges);
          if (parsed.name) setName(String(parsed.name));
          notify(`Imported ${parsed.nodes.length} nodes & ${parsed.edges.length} edges!`);
        }
      } catch {
        notify("Invalid workflow JSON file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  if (!workflow) {
    return (
      <div className="h-[70vh] flex items-center justify-center text-sm text-slate-400">
        Loading visual workflow studio...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#5b4ce6] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* Top Studio Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] px-4 py-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Link
            href="/app/workflows"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-w-0 flex-1 max-w-md bg-transparent text-sm sm:text-base font-bold outline-none focus:underline"
          />
          <span className="rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[11px] font-semibold">
            v{workflow.version}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportWorkflowJson}
            title="Export GitOps JSON"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/10 px-2.5 py-2 text-xs font-semibold hover:border-[#635bff] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>

          <label
            title="Import GitOps JSON"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/10 px-2.5 py-2 text-xs font-semibold hover:border-[#635bff] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" /> Import
            <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
          </label>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#121428] px-3 py-2 text-xs font-semibold outline-none"
          >
            <option value="ACTIVE">ACTIVE</option>
            <option value="PAUSED">PAUSED</option>
            <option value="DRAFT">DRAFT</option>
          </select>

          <button
            type="button"
            disabled={saving}
            onClick={saveGraph}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs font-semibold hover:border-[#635bff] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" /> {saving ? "Saving..." : "Save"}
          </button>

          <button
            type="button"
            disabled={running}
            onClick={runWorkflowLive}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6b62f8] to-[#5648e6] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-[#5d50ee]/30 hover:brightness-110 cursor-pointer disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5" /> {running ? "Executing..." : "Run Live"}
          </button>
        </div>
      </div>

      {/* Studio 3-Column Layout: Palette | Canvas | Inspector */}
      <div className="grid grid-cols-1 md:grid-cols-[185px_1fr_290px] xl:grid-cols-[205px_1fr_315px] gap-4 min-h-[620px]">
        {/* Left Node Palette */}
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] p-3.5 overflow-y-auto max-h-[650px] space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Add Nodes
          </div>
          {NODE_PALETTE.map((grp) => {
            const Icon = grp.icon;
            return (
              <div key={grp.group} className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-[#a8abca]">
                  <Icon className="h-3.5 w-3.5 text-[#6d66f5]" />
                  {grp.group}
                </div>
                {grp.items.map((item) => (
                  <button
                    key={item.nodeType}
                    type="button"
                    onClick={() => addNode(item.label, item.nodeType, grp.category)}
                    className="w-full flex items-center justify-between rounded-lg border border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.03] px-2.5 py-2 text-left text-xs font-medium hover:border-[#635bff]/50 transition cursor-pointer"
                  >
                    <span className="truncate">{item.label}</span>
                    <Plus className="h-3 w-3 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            );
          })}
        </div>

        {/* Center React Flow Canvas */}
        <div className="h-[620px] xl:h-[650px] rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden bg-[#f8f9fd] dark:bg-[#070814]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            onNodeClick={(_, node) => {
              setSelectedNodeId(node.id);
              setInspectorTab("config");
            }}
            fitView
          >
            <Background gap={20} size={1} color="rgba(124,116,255,0.2)" />
            <Controls />
            <MiniMap
              nodeColor="#6d66f5"
              maskColor="rgba(5, 6, 15, 0.2)"
            />
          </ReactFlow>
        </div>

        {/* Right Inspector & Trace Drawer */}
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d1b] p-4 flex flex-col max-h-[650px]">
          <div className="grid grid-cols-5 gap-1 rounded-xl bg-slate-100 dark:bg-white/[0.05] p-1 text-[10px] font-semibold mb-4">
            {(
              [
                { id: "config", label: "Node" },
                { id: "trace", label: "Trace" },
                { id: "history", label: "Runs" },
                { id: "versions", label: "Diff" },
                { id: "stress", label: "Stress" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setInspectorTab(t.id)}
                className={`rounded-lg py-1.5 transition cursor-pointer ${
                  inspectorTab === t.id
                    ? "bg-white dark:bg-[#191b33] text-[#5b4ce6] dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {inspectorTab === "config" && (
            <div className="flex-1 overflow-y-auto space-y-4">
              {!selectedNode ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Click any node on the canvas to configure its label, parameters, or remove it.
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Node Label
                    </label>
                    <input
                      value={selectedNode.data.label}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNodes((nds) =>
                          nds.map((n) =>
                            n.id === selectedNode.id
                              ? { ...n, data: { ...n.data, label: val } }
                              : n
                          )
                        );
                      }}
                      className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-xs outline-none focus:border-[#635bff]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Node Type
                    </label>
                    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-xs font-mono text-slate-500">
                      {selectedNode.data.nodeType}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Configuration JSON
                    </label>
                    <textarea
                      rows={6}
                      defaultValue={JSON.stringify(selectedNode.data.config ?? {}, null, 2)}
                      onBlur={(e) => {
                        try {
                          const parsed = JSON.parse(e.target.value);
                          setNodes((nds) =>
                            nds.map((n) =>
                              n.id === selectedNode.id
                                ? { ...n, data: { ...n.data, config: parsed } }
                                : n
                            )
                          );
                        } catch {
                          // ignore invalid intermediate json
                        }
                      }}
                      className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#070812] p-3 font-mono text-[11px] outline-none focus:border-[#635bff]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={deleteSelectedNode}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove Node
                  </button>
                </>
              )}
            </div>
          )}

          {inspectorTab === "trace" && (
            <div className="flex-1 overflow-y-auto space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Test Event Payload (JSON)
                </label>
                <textarea
                  rows={4}
                  value={testPayload}
                  onChange={(e) => setTestPayload(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#070812] p-2.5 font-mono text-[11px] outline-none focus:border-[#635bff]"
                />
              </div>

              {activeRun ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                      <Activity className="h-3.5 w-3.5" /> {activeRun.status}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {activeRun.durationMs}ms · {activeRun.tokensUsed} tok
                    </span>
                  </div>

                  {/* Execution Latency Flamegraph Waterfall */}
                  <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-[#070812] p-3 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Execution Latency Flamegraph
                    </div>
                    {(() => {
                      const totalMs = Math.max(
                        1,
                        activeRun.steps.reduce((acc, s) => acc + s.durationMs, 0)
                      );
                      let offsetMs = 0;
                      return activeRun.steps.map((step) => {
                        const leftPct = (offsetMs / totalMs) * 100;
                        const widthPct = Math.max(8, (step.durationMs / totalMs) * 100);
                        offsetMs += step.durationMs;
                        return (
                          <div key={`flame_${step.id}`} className="space-y-0.5">
                            <div className="flex justify-between text-[10px]">
                              <span className="truncate font-medium">{step.nodeLabel}</span>
                              <span className="font-mono text-[#5b4ce6] dark:text-[#b8b6ff]">
                                {step.durationMs}ms
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-white/10 relative overflow-hidden">
                              <div
                                className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-[#8b8df8] to-[#5848e8]"
                                style={{
                                  left: `${Math.min(92, leftPct)}%`,
                                  width: `${Math.min(100 - leftPct, widthPct)}%`,
                                }}
                              />
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                  {activeRun.steps.map((step, i) => (
                    <details
                      key={step.id}
                      open={i === activeRun.steps.length - 1}
                      className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] p-2.5"
                    >
                      <summary className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                        <span className="truncate">
                          {i + 1}. {step.nodeLabel}
                        </span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                          {step.durationMs}ms
                        </span>
                      </summary>
                      <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 text-indigo-100 p-2 text-[10px] leading-relaxed">
                        {JSON.stringify(JSON.parse(step.outputJson || "{}"), null, 2)}
                      </pre>
                    </details>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-slate-400">
                  Click &ldquo;Run Live&rdquo; to execute the DAG and inspect step-by-step traces.
                </div>
              )}
            </div>
          )}

          {inspectorTab === "history" && (
            <div className="flex-1 overflow-y-auto space-y-2">
              {workflow.runs.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">No runs yet.</div>
              ) : (
                workflow.runs.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setActiveRun(r);
                      setInspectorTab("trace");
                    }}
                    className="w-full flex items-center justify-between rounded-xl border border-slate-100 dark:border-white/[0.06] p-2.5 text-left hover:border-[#635bff]/50 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            r.status === "SUCCESS" ? "bg-emerald-500" : "bg-rose-500"
                          }`}
                        />
                        {r.status} · {r.triggeredBy}
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock className="h-3 w-3" />
                        {new Date(r.startedAt).toLocaleString()}
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[#5b4ce6] dark:text-[#a5a3ff]">
                      {r.durationMs}ms
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
          {inspectorTab === "versions" && (
            <div className="flex-1 overflow-y-auto space-y-2.5">
              {snapshots.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Save the workflow graph to create version snapshots for 1-click rollback.
                </div>
              ) : (
                snapshots.map((snap) => {
                  let nCount = 0;
                  let eCount = 0;
                  try {
                    nCount = (JSON.parse(snap.nodesJson) as unknown[]).length;
                    eCount = (JSON.parse(snap.edgesJson) as unknown[]).length;
                  } catch {
                    // ignore
                  }
                  const diff = computeGraphDiff(
                    snap.nodesJson,
                    snap.edgesJson,
                    JSON.stringify(nodes),
                    JSON.stringify(edges)
                  );
                  return (
                    <div
                      key={snap.id}
                      className="rounded-xl border border-slate-100 dark:border-white/[0.08] bg-slate-50/60 dark:bg-white/[0.02] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                          <History className="h-3.5 w-3.5 text-[#635bff]" /> v{snap.version}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {nCount} nodes · {eCount} edges
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-[#9c9fbe]">
                        {snap.label}
                      </div>
                      <div
                        className={`inline-block rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          diff.isIdentical
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {diff.summary}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-slate-400">
                          {new Date(snap.createdAt).toLocaleString()}
                        </span>
                        <button
                          type="button"
                          disabled={restoringId === snap.id}
                          onClick={() => restoreSnapshot(snap.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#5e54f0]/15 px-2.5 py-1 text-[10px] font-semibold text-[#5b4ce6] dark:text-[#b8b6ff] hover:bg-[#5e54f0] hover:text-white transition cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                          {restoringId === snap.id ? "..." : "Restore"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {inspectorTab === "stress" && (
            <div className="flex-1 overflow-y-auto space-y-3.5">
              <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-[#070812] p-3 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Gauge className="h-3.5 w-3.5 text-[#635bff]" /> Chaos & Load Stress Lab
                </div>

                <div>
                  <div className="text-[10px] font-semibold text-slate-400 mb-1">
                    Concurrent Iterations
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[10, 25, 50].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setStressIterations(n)}
                        className={`rounded-lg py-1.5 text-[11px] font-bold transition cursor-pointer ${
                          stressIterations === n
                            ? "bg-[#635bff] text-white"
                            : "bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10"
                        }`}
                      >
                        {n} runs
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-semibold text-slate-400 mb-1">
                    Chaos Fault Injection
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[0, 5, 15].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setStressChaosPct(pct)}
                        className={`rounded-lg py-1.5 text-[11px] font-bold transition cursor-pointer ${
                          stressChaosPct === pct
                            ? "bg-amber-500 text-white"
                            : "bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10"
                        }`}
                      >
                        {pct}% faults
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={stressRunning}
                  onClick={async () => {
                    setStressRunning(true);
                    const res = await fetch(`/api/workflows/${workflowId}/stress`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        iterations: stressIterations,
                        chaosFaultRate: stressChaosPct / 100,
                      }),
                    });
                    setStressRunning(false);
                    if (res.ok) {
                      const json = await res.json();
                      setStressReport(json.report);
                      setToast(
                        `Stress test complete: P95 ${json.report.percentiles.p95Ms}ms · ${json.report.slaPct}% SLA`
                      );
                      setTimeout(() => setToast(null), 3500);
                    }
                  }}
                  className="w-full rounded-xl bg-gradient-to-r from-[#685ef7] to-[#5648e6] py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {stressRunning ? "Running Stress Batch..." : "Run Stress Benchmark"}
                </button>
              </div>

              {stressReport ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] p-2.5">
                      <div className="text-[10px] text-slate-400">P50 / P95 Latency</div>
                      <div className="text-xs font-bold mt-0.5">
                        {stressReport.percentiles.p50Ms}ms /{" "}
                        <span className="text-[#5b4ce6] dark:text-[#b4b2ff]">
                          {stressReport.percentiles.p95Ms}ms
                        </span>
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] p-2.5">
                      <div className="text-[10px] text-slate-400">P99 / Resilience SLA</div>
                      <div className="text-xs font-bold mt-0.5">
                        {stressReport.percentiles.p99Ms}ms ·{" "}
                        <span
                          className={
                            stressReport.slaPct >= 95
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-amber-500"
                          }
                        >
                          {stressReport.slaPct}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Latency Distribution Histogram */}
                  <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-[#070812] p-3 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
                      <span>Latency Histogram</span>
                      <span>{stressReport.percentiles.throughputOpsPerSec} ops/s</span>
                    </div>
                    {(() => {
                      const maxBucket = Math.max(
                        1,
                        ...stressReport.percentiles.histogram.map((b) => b.count)
                      );
                      return stressReport.percentiles.histogram.map((b) => (
                        <div key={b.bucket} className="space-y-0.5">
                          <div className="flex justify-between text-[10px]">
                            <span className="font-mono text-slate-500 dark:text-slate-300">
                              {b.bucket}
                            </span>
                            <span className="font-bold">{b.count}</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#8b8df8] to-[#5848e8]"
                              style={{ width: `${Math.max(4, (b.count / maxBucket) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ));
                    })()}
                  </div>

                  {stressReport.bottleneckNode && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px]">
                      <div className="font-bold text-amber-700 dark:text-amber-300">
                        Bottleneck Node: {stressReport.bottleneckNode.nodeLabel}
                      </div>
                      <div className="text-amber-700/80 dark:text-amber-200/80 mt-0.5">
                        Avg {stressReport.bottleneckNode.avgDurationMs}ms ({stressReport.bottleneckNode.sharePct}% of critical path)
                      </div>
                    </div>
                  )}

                  {stressReport.sampleFailures.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-rose-500 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" /> Injected Chaos Faults ({stressReport.failed})
                      </div>
                      {stressReport.sampleFailures.map((f) => (
                        <div
                          key={`${f.iteration}-${f.failedNode}`}
                          className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-2 text-[10px]"
                        >
                          <div className="font-bold text-rose-500">
                            Run #{f.iteration} · {f.failedNode}
                          </div>
                          <div className="text-slate-500 dark:text-slate-300">{f.error}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-slate-400">
                  Run a synthetic chaos & load batch to compute P50/P95/P99 histograms and critical-path bottlenecks.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
