import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// 요청한 사용자 확인 (앱이 보낸 JWT) + DB 쓰기용 service role 클라이언트
export async function getContext(req: Request): Promise<{ userId: string; db: SupabaseClient } | null> {
  const url = Deno.env.get("SUPABASE_URL")!;
  const authHeader = req.headers.get("Authorization") ?? "";
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user) return null;
  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  return { userId: data.user.id, db };
}

export async function loadSettings(db: SupabaseClient): Promise<Record<string, unknown>> {
  const { data, error } = await db.from("app_settings").select("key, value");
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
}

export async function activeTemplate(db: SupabaseClient, key: string) {
  const { data, error } = await db
    .from("prompt_templates")
    .select("content, version")
    .eq("key", key)
    .eq("active", true)
    .single();
  if (error) throw error;
  return data as { content: string; version: number };
}

// ANTHROPIC_API_KEY 는 Supabase 시크릿으로 설정한다
export const anthropic = new Anthropic();

// 정책상 거절되면 서버가 자동으로 다른 모델로 다시 시도하도록 fallbacks 를 켠다
export const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export function textOf(content: Anthropic.Beta.BetaContentBlock[]): string {
  return content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

type Effort = "low" | "medium" | "high" | "xhigh" | "max";
const EFFORTS: Effort[] = ["low", "medium", "high", "xhigh", "max"];

// 설정값이 잘못돼도 안전한 기본값으로
export function effortOf(value: unknown, fallback: Effort): Effort {
  return EFFORTS.includes(value as Effort) ? (value as Effort) : fallback;
}
