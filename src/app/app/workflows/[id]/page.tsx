import React from "react";
import { WorkflowStudioClient } from "@/components/app/WorkflowStudioClient";

export const dynamic = "force-dynamic";

export default async function WorkflowEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <WorkflowStudioClient workflowId={id} />;
}
