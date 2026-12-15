// 나를 닮은 AI 와 대화 + "나라면 이렇게 말해" 교정 저장
import { anthropic, corsHeaders, effortOf, FALLBACK_BETA, getContext, json, loadSettings, textOf } from "../_shared/common.ts";

type Body =
  | { action?: "send"; message: string }
  | { action: "correct"; message_id: number; content: string };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const ctx = await getContext(req);
  if (!ctx) return json({ error: "unauthorized" }, 401);
  const { userId, db } = ctx;
  const body = await req.json() as Body;

  try {
    const { data: persona } = await db
      .from("personas")
      .select("id, system_prompt")
      .eq("user_id", userId)
      .eq("is_current", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!persona) return json({ error: "먼저 검사를 완료해 주세요." }, 400);

    if (body.action === "correct") {
      const content = (body.content ?? "").trim().slice(0, 500);
      if (!content) return json({ error: "고칠 문장을 입력해 주세요." }, 400);
      const { data: original } = await db
        .from("chat_messages")
        .select("id, content, role, user_id")
        .eq("id", body.message_id)
        .single();
      if (!original || original.user_id !== userId || original.role !== "assistant") {
        return json({ error: "고칠 수 없는 메시지예요." }, 400);
      }
      // 직전 사용자 메시지를 맥락으로 저장 (무엇에 대한 답이었는지)
      const { data: prev } = await db
        .from("chat_messages")
        .select("content")
        .eq("persona_id", persona.id)
        .eq("role", "user")
        .lt("id", original.id)
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();
      await db.from("voice_samples").insert({
        user_id: userId, persona_id: persona.id, source: "correction",
        context: prev?.content ?? original.content, content,
      });
      await db.from("chat_messages").update({ content }).eq("id", original.id);
      return json({ ok: true });
    }

    const message = (body.message ?? "").trim().slice(0, 2000);
    if (!message) return json({ error: "메시지를 입력해 주세요." }, 400);
    const settings = await loadSettings(db);

    const keywords = (settings.crisis_keywords as string[]) ?? [];
    const flagged = keywords.some((k) => message.includes(k));

    const historyLimit = Number(settings.chat_history_limit ?? 20);
    const exampleLimit = Number(settings.voice_example_limit ?? 12);
    const recent = (source: string, limit: number) =>
      db.from("voice_samples").select("context, content, source").eq("user_id", userId).eq("source", source)
        .order("created_at", { ascending: false }).limit(limit);
    // 교정 > 상황 미션 > 실제 글 순으로 채운다 (교정이 가장 정확한 신호)
    const [{ data: history }, { data: corrections }, { data: scenario }, { data: imports }] = await Promise.all([
      db.from("chat_messages").select("role, content").eq("persona_id", persona.id)
        .order("id", { ascending: false }).limit(historyLimit),
      recent("correction", exampleLimit),
      recent("scenario", exampleLimit),
      recent("import", exampleLimit),
    ]);
    const ordered = [
      ...(corrections ?? []).slice(0, Math.ceil(exampleLimit / 2)),
      ...(scenario ?? []).slice(0, Math.ceil(exampleLimit / 3)),
      // 매 턴 같은 예시를 써야 프롬프트 캐시가 유지된다
      ...(imports ?? []),
    ].slice(0, exampleLimit);
    const examples = ordered.length
      ? "\n\n[실제 말투 예시: 사용자가 직접 쓴 문장]\n" +
        ordered.map((s) => `- 상황/상대: ${s.context}\n  사용자: ${s.content}`).join("\n")
      : "";

    const messages = [...(history ?? [])].reverse().map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));
    messages.push({ role: "user", content: message });

    const response = await anthropic.beta.messages.create({
      model: String(settings.model ?? "claude-opus-5-5"),
      max_tokens: 16000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      cache_control: { type: "ephemeral" },
      output_config: { effort: effortOf(settings.chat_effort, "low") },
      system: persona.system_prompt + examples,
      messages,
    });
    const reply = response.stop_reason === "refusal"
      ? "음, 그 얘기는 내가 답하기 어려워. 다른 얘기 해볼까?"
      : textOf(response.content).trim();

    await db.from("chat_messages").insert({
      persona_id: persona.id, user_id: userId, role: "user", content: message, flagged,
    });
    const { data: saved } = await db.from("chat_messages")
      .insert({ persona_id: persona.id, user_id: userId, role: "assistant", content: reply })
      .select("id, role, content, created_at")
      .single();

    return json({ reply: saved, crisis_message: flagged ? settings.crisis_message : null });
  } catch (e) {
    console.error(e);
    return json({ error: "대화 중 문제가 생겼어요." }, 500);
  }
});
