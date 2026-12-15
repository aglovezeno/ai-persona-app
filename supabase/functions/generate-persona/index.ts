// 검사 응답 + 상황 답장 -> 점수 계산 -> Claude 로 페르소나 카드/말투 생성 -> 저장
import {
  activeTemplate, anthropic, corsHeaders, effortOf, FALLBACK_BETA, getContext, json, loadSettings, textOf,
} from "../_shared/common.ts";
import { computeScores, describeScores, fillTemplate, type Answer } from "../_shared/scoring.ts";

type VoiceInput = { scenario_id: number; content: string };

const CARD_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["name", "tagline", "summary", "strengths", "cautions", "in_relationships", "under_stress", "voice"],
  properties: {
    name: { type: "string" },
    tagline: { type: "string" },
    summary: { type: "string" },
    strengths: { type: "array", items: { type: "string" } },
    cautions: { type: "array", items: { type: "string" } },
    in_relationships: { type: "string" },
    under_stress: { type: "string" },
    voice: {
      type: "object",
      additionalProperties: false,
      required: ["speech_level", "sentence_length", "emoji", "endings", "fillers", "catchphrases"],
      properties: {
        speech_level: { type: "string", enum: ["banmal", "jondaetmal"] },
        sentence_length: { type: "string", enum: ["short", "medium", "long"] },
        emoji: { type: "string", enum: ["none", "some", "lots"] },
        endings: { type: "array", items: { type: "string" } },
        fillers: { type: "array", items: { type: "string" } },
        catchphrases: { type: "array", items: { type: "string" } },
      },
    },
  },
};

type Card = {
  name: string; tagline: string; summary: string; strengths: string[]; cautions: string[];
  in_relationships: string; under_stress: string;
  voice: {
    speech_level: "banmal" | "jondaetmal"; sentence_length: "short" | "medium" | "long";
    emoji: "none" | "some" | "lots"; endings: string[]; fillers: string[]; catchphrases: string[];
  };
};

const LABELS: Record<string, string> = {
  banmal: "반말", jondaetmal: "존댓말", short: "짧게", medium: "보통", long: "길게",
  none: "거의 안 씀", some: "가끔", lots: "자주",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const ctx = await getContext(req);
  if (!ctx) return json({ error: "unauthorized" }, 401);
  const { userId, db } = ctx;

  const body = await req.json() as { nickname?: string; answers?: Answer[]; voice?: VoiceInput[] };
  const nickname = (body.nickname ?? "").trim().slice(0, 20) || "나";
  const answers = Array.isArray(body.answers) ? body.answers : [];
  const voice = (Array.isArray(body.voice) ? body.voice : [])
    .filter((v) => typeof v.content === "string" && v.content.trim())
    .map((v) => ({ scenario_id: v.scenario_id, content: v.content.trim().slice(0, 500) }));

  try {
    const settings = await loadSettings(db);
    const [{ data: indicators }, { data: questions }, { data: scenarios }] = await Promise.all([
      db.from("indicators").select("key, name_ko, low_label, high_label, derived_from").order("sort"),
      db.from("questions").select("id, kind, indicator_key, pref_key, reverse, weight").eq("active", true),
      db.from("scenarios").select("id, situation, message"),
    ]);
    if (!indicators || !questions) throw new Error("검사 설정을 불러오지 못했어요");

    const result = computeScores(indicators, questions, answers, {
      minMsPerQuestion: Number(settings.min_ms_per_question ?? 1000),
    });
    const balanced = (settings.balanced_range as [number, number]) ?? [40, 60];

    const scenarioById = new Map((scenarios ?? []).map((s) => [s.id, s]));
    const samples = voice
      .map((v) => {
        const s = scenarioById.get(v.scenario_id);
        return s ? { context: `${s.situation}: "${s.message}"`, content: v.content } : null;
      })
      .filter((s): s is { context: string; content: string } => s !== null);

    const cardTpl = await activeTemplate(db, "persona_card");
    const prompt = fillTemplate(cardTpl.content, {
      nickname,
      scores: describeScores(indicators, result.scores, balanced),
      preferences: Object.entries(result.preferences).map(([k, v]) => `- ${k}: ${LABELS[v] ?? v}`).join("\n") || "(없음)",
      samples: samples.map((s) => `- ${s.context}\n  → 사용자 답장: "${s.content}"`).join("\n") || "(없음)",
    });

    const response = await anthropic.beta.messages.create({
      model: String(settings.model ?? "claude-opus-5-5"),
      max_tokens: 16000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      output_config: {
        effort: effortOf(settings.persona_effort, "medium"),
        format: { type: "json_schema", schema: CARD_SCHEMA },
      },
      messages: [{ role: "user", content: prompt }],
    });
    if (response.stop_reason === "refusal") return json({ error: "페르소나를 만들지 못했어요. 다시 시도해 주세요." }, 422);
    const card = JSON.parse(textOf(response.content)) as Card;

    // 사용자가 고른 말투 선호가 있으면 그것을 우선
    if (result.preferences.speech_level === "banmal" || result.preferences.speech_level === "jondaetmal") {
      card.voice.speech_level = result.preferences.speech_level;
    }

    const chatTpl = await activeTemplate(db, "chat_system");
    const join = (a: string[]) => a.join(", ") || "(없음)";
    const systemPrompt = fillTemplate(chatTpl.content, {
      nickname,
      persona_name: card.name,
      summary: card.summary,
      in_relationships: card.in_relationships,
      under_stress: card.under_stress,
      strengths: join(card.strengths),
      speech_level: LABELS[card.voice.speech_level],
      sentence_length: LABELS[card.voice.sentence_length],
      emoji: LABELS[card.voice.emoji],
      endings: join(card.voice.endings),
      fillers: join(card.voice.fillers),
      catchphrases: join(card.voice.catchphrases),
    });

    await db.from("profiles").upsert({ id: userId, nickname });
    await db.from("personas").update({ is_current: false }).eq("user_id", userId);
    const { data: persona, error: insertError } = await db
      .from("personas")
      .insert({
        user_id: userId,
        scores: result.scores,
        preferences: result.preferences,
        reliability: result.reliability,
        card: { name: card.name, tagline: card.tagline, summary: card.summary, strengths: card.strengths,
          cautions: card.cautions, in_relationships: card.in_relationships, under_stress: card.under_stress },
        voice: card.voice,
        system_prompt: systemPrompt,
        card_prompt_version: cardTpl.version,
        chat_prompt_version: chatTpl.version,
      })
      .select()
      .single();
    if (insertError) throw insertError;

    await db.from("test_responses").insert({ user_id: userId, persona_id: persona.id, answers });
    if (samples.length) {
      await db.from("voice_samples").insert(
        samples.map((s) => ({ user_id: userId, persona_id: persona.id, source: "scenario", ...s })),
      );
    }

    return json({ persona });
  } catch (e) {
    console.error(e);
    return json({ error: "페르소나 생성 중 문제가 생겼어요." }, 500);
  }
});
