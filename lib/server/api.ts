import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { verifyKindleToken } from "@/lib/server/kindle-auth";
import { createClient } from "@/lib/supabase/server";
import { isAllowed } from "@/lib/supabase/env";
import { createAdminClient } from "@/lib/supabase/admin";

export type Mode = "low" | "steady" | "flow";
export type Kind = "focus" | "break" | "switch";
export type Db = ReturnType<typeof createAdminClient>;

export const unauthorized = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });

/** Returns the admin DB client if the caller is the allowed user (or the signed-in Kindle), else null. */
export async function authedDb() {
  const auth = (await headers()).get("authorization");
  if (auth?.startsWith("Bearer ")) {
    const db = createAdminClient();
    return (await verifyKindleToken(db, auth.slice(7).trim())) ? db : null;
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!isAllowed(data.user?.email)) return null;
  return createAdminClient();
}

/** Signed-in user only: refuses the Kindle bearer token. For routes the Kindle never calls (the phone Today board). */
export async function authedSession(): Promise<boolean> {
  if ((await headers()).get("authorization")) return false;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return isAllowed(data.user?.email);
}

type SettingsRow = {
  low_min: number;
  steady_min: number;
  flow_min: number;
  keepgoing_min: number;
  break_min: number;
  switch_min: number;
};

export function settingsOut(r: SettingsRow) {
  return {
    low: Number(r.low_min),
    steady: Number(r.steady_min),
    flow: Number(r.flow_min),
    keepGoing: Number(r.keepgoing_min),
    break: Number(r.break_min),
    switch: Number(r.switch_min),
  };
}

export type SessionRow = {
  id: string;
  kind: Kind;
  mode: Mode | null;
  notion_task_id: string | null;
  task_title: string;
  first_step: string;
  started_at: string;
  ends_at: string;
  status: string;
  handled_at: string | null;
  notion_failed: boolean;
  focus_total_ms: number;
  effort: string | null;
  from_session_id: string | null;
  resume_pending: boolean;
};

export function sessionOut(r: SessionRow | null) {
  if (!r) return null;
  return {
    id: r.id,
    kind: r.kind,
    mode: r.mode,
    notionTaskId: r.notion_task_id,
    taskTitle: r.task_title,
    firstStep: r.first_step,
    startedAt: new Date(r.started_at).getTime(),
    endsAt: new Date(r.ends_at).getTime(),
    focusTotalMs: Number(r.focus_total_ms),
  };
}

export async function loadSettings(db: Db) {
  const { data } = await db.from("settings").select("*").eq("id", 1).single();
  return data as SettingsRow;
}

export async function loadActive(db: Db) {
  const { data } = await db.from("sessions").select("*").eq("status", "running").maybeSingle();
  return data as SessionRow | null;
}
