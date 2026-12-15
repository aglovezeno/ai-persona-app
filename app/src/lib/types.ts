export type Question = {
  id: number;
  kind: 'likert' | 'choice';
  text: string;
  options: { value: string; label: string }[] | null;
};

export type Scenario = { id: number; situation: string; message: string };

export type Indicator = {
  key: string;
  name_ko: string;
  low_label: string;
  high_label: string;
  show_in_result: boolean;
};

export type Persona = {
  id: string;
  scores: Record<string, number>;
  reliability: 'ok' | 'low';
  card: {
    name: string;
    tagline: string;
    summary: string;
    strengths: string[];
    cautions: string[];
    in_relationships: string;
    under_stress: string;
  };
  voice: { speech_level: string; endings: string[]; fillers: string[]; catchphrases: string[] };
  created_at: string;
};

export type ChatMessage = { id: number; role: 'user' | 'assistant'; content: string; created_at: string };

export type Answer = { question_id: number; value: number | string; ms: number };
