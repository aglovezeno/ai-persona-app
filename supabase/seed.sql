-- 초기 데이터: 지표, 문항, 상황 미션, 프롬프트, 설정
-- Big Five 문항은 IPIP(공개 도메인, https://ipip.ori.org/) 문항을 한국어 일상 표현으로 다듬은 것.
-- 애착/방어 문항은 자체 제작(검증된 척도 아님).

insert into public.indicators (key, name_ko, layer, low_label, high_label, description, derived_from, show_in_result, sort) values
  ('extraversion', '외향성', 'big_five', '차분한', '활발한', '사람과 자극에서 에너지를 얻는 정도', null, true, 1),
  ('agreeableness', '친화성', 'big_five', '솔직한', '다정한', '타인을 배려하고 협력하는 정도', null, true, 2),
  ('conscientiousness', '성실성', 'big_five', '자유로운', '꼼꼼한', '계획하고 끝까지 해내는 정도', null, true, 3),
  ('stability', '정서 안정성', 'big_five', '섬세한', '단단한', '스트레스에도 마음이 평온한 정도', null, true, 4),
  ('openness', '개방성', 'big_five', '현실적인', '호기심 많은', '새로운 경험과 생각을 즐기는 정도', null, true, 5),
  ('jung_energy', '에너지 방향', 'jung', '내향', '외향', '융: 관심이 안(내면)과 밖(외부) 중 어디로 향하는가', 'extraversion', false, 6),
  ('jung_perception', '인식 기능', 'jung', '감각', '직관', '융: 구체적 사실 vs 가능성과 의미', 'openness', false, 7),
  ('jung_judgment', '판단 기능', 'jung', '사고', '감정', '융: 논리 기준 vs 관계와 가치 기준', 'agreeableness', false, 8),
  ('jung_lifestyle', '생활 양식', 'jung', '즉흥', '계획', '융 유형론 확장: 열어두기 vs 정해두기', 'conscientiousness', false, 9),
  ('attach_anxiety', '관계 불안', 'attachment', '여유로운', '마음 쓰는', '관계에서 버림받을까 걱정하는 정도', null, false, 10),
  ('attach_avoidance', '친밀감 회피', 'attachment', '다가가는', '거리 두는', '가까워지는 것이 부담스러운 정도', null, false, 11),
  ('defense_mature', '성숙한 대처', 'defense', '참는 편', '승화하는 편', '프로이트 방어기제 중 유머·승화 경향', null, false, 12),
  ('defense_avoidant', '회피형 대처', 'defense', '직면하는 편', '미루는 편', '프로이트 방어기제 중 부인·합리화 경향', null, false, 13);

insert into public.questions (kind, indicator_key, text, reverse, sort) values
  ('likert', 'extraversion', '모임에 가면 먼저 말을 거는 편이다', false, 1),
  ('likert', 'agreeableness', '친구가 힘들어 보이면 내 일을 미루고라도 들어준다', false, 2),
  ('likert', 'conscientiousness', '여행 가기 전 일정을 미리 짜두는 편이다', false, 3),
  ('likert', 'stability', '사소한 일에도 걱정이 오래 간다', true, 4),
  ('likert', 'openness', '처음 보는 음식이나 장소에 끌린다', false, 5),
  ('likert', 'attach_anxiety', '답장이 늦으면 내가 뭘 잘못했나 생각한다', false, 6),
  ('likert', 'extraversion', '사람들 사이에서 주목받는 게 불편하다', true, 7),
  ('likert', 'agreeableness', '다른 사람 일에는 별로 관심이 없다', true, 8),
  ('likert', 'defense_mature', '힘든 일도 나중엔 웃으며 얘기하는 편이다', false, 9),
  ('likert', 'conscientiousness', '해야 할 일은 바로바로 처리한다', false, 10),
  ('likert', 'stability', '대부분의 시간 마음이 편안하다', false, 11),
  ('likert', 'openness', '상상하거나 공상하는 걸 좋아한다', false, 12),
  ('likert', 'attach_avoidance', '너무 가까워지면 혼자만의 시간이 필요해진다', false, 13),
  ('likert', 'extraversion', '모임에서 분위기를 띄우는 역할을 자주 한다', false, 14),
  ('likert', 'defense_avoidant', '불편한 일은 일단 생각 안 하려고 한다', false, 15),
  ('likert', 'agreeableness', '다른 사람의 기분 변화를 금방 알아챈다', false, 16),
  ('likert', 'conscientiousness', '물건을 아무 데나 두는 편이다', true, 17),
  ('likert', 'stability', '기분이 자주 오르락내리락한다', true, 18),
  ('likert', 'openness', '추상적인 이야기는 지루하게 느껴진다', true, 19),
  ('likert', 'attach_anxiety', '가까운 사람이 나를 떠날까 봐 걱정될 때가 있다', false, 20),
  ('likert', 'extraversion', '말수가 적은 편이다', true, 21),
  ('likert', 'defense_mature', '스트레스는 운동이나 취미로 풀어낸다', false, 22),
  ('likert', 'agreeableness', '말로 상대를 이기고 싶을 때가 많다', true, 23),
  ('likert', 'conscientiousness', '할 일을 자꾸 미루게 된다', true, 24),
  ('likert', 'attach_avoidance', '속마음을 털어놓는 게 어색하다', false, 25),
  ('likert', 'stability', '쉽게 짜증이 나지 않는다', false, 26),
  ('likert', 'openness', '새로운 아이디어가 자주 떠오른다', false, 27),
  ('likert', 'defense_avoidant', '일이 잘못되면 그럴 만한 이유부터 찾는다', false, 28);

insert into public.questions (kind, pref_key, text, options, sort) values
  ('choice', 'speech_level', '나를 닮은 AI가 어떤 말투로 말하면 좋을까요?', '[{"value":"banmal","label":"편하게 반말"},{"value":"jondaetmal","label":"부드럽게 존댓말"}]', 29),
  ('choice', 'length', '대화할 때 나는 보통...', '[{"value":"short","label":"짧고 간단하게"},{"value":"long","label":"길고 자세하게"}]', 30);

insert into public.scenarios (situation, message, sort) values
  ('친한 친구에게 카톡이 왔어요', '나 오늘 면접 떨어졌어...', 1),
  ('단톡방에 이런 메시지가 올라왔어요', '주말에 뭐 함? 다들 시간 돼?', 2),
  ('친구가 갑자기 이렇게 물어요', '요즘 너 뭐에 빠져 있어?', 3),
  ('동료가 이렇게 부탁해요', '혹시 이 자료 오늘까지 같이 봐줄 수 있어요?', 4),
  ('친구가 약속에 30분 늦는다고 해요', '미안 ㅠㅠ 나 30분 정도 늦을 듯', 5),
  ('오랜만에 연락한 친구가 물어요', '와 진짜 오랜만이다! 잘 지냈어?', 6),
  ('친구가 고민을 털어놔요', '나 회사 그만둘까 고민 중이야', 7);

insert into public.prompt_templates (key, version, content, note, active) values
('persona_card', 1, $tpl$너는 심리학(성격 5요인, 융의 심리유형, 애착이론, 프로이트 방어기제)을 이해하는 페르소나 작가다.
아래 검사 결과와 사용자가 직접 쓴 답장 문장을 바탕으로, 이 사람을 닮은 AI 페르소나의 프로필을 만든다.

[사용자 닉네임]
{{nickname}}

[지표 점수 (0~100, 50이 평균)]
{{scores}}

[대화 선호]
{{preferences}}

[사용자가 상황별로 직접 쓴 답장 (공통 테스트)]
{{samples}}

[말투 통계]
{{voice_stats}}

[사용자가 가져온 실제 글 일부 (개인정보는 지워져 있음)]
{{imported}}

작성 규칙
- 점수는 숫자로 언급하지 말고 일상 언어로 풀어 쓴다. 진단이나 병리적 표현을 쓰지 않는다.
- name: 이 사람을 표현하는 짧은 별칭 (예: "조용한 탐험가"). tagline: 한 줄 요약.
- strengths 3개, cautions 2개는 따뜻하고 구체적으로.
- in_relationships, under_stress: 각각 2문장 이내.
- voice_insight: 말투 통계와 실제 글을 성격 점수와 대조해 "이 사람이 왜 이렇게 대화하는지"를 해석한다.
  summary: 대화 스타일 한 줄 요약. contrasts: 검사 결과와 실제 말투가 일치하거나 다른 점 2~3개
  (예: "검사상 외향적이지만 실제 메시지는 짧고 신중해요. 글로는 거리를 재는 편이에요"). why: 그 심리적 이유 2문장 이내.
  실제 글이 없으면 상황 미션 답장만으로 해석하고, 둘 다 없으면 성격 점수로 추정한다고 밝힌다.
- voice: 최종 말투 프로필. 실제 글 통계를 가장 우선하고, 상황 미션 답장으로 보완하며, 둘 다 부족할 때만 성격과 대화 선호로 추정한다.
  endings: 자주 쓰는 어미, fillers: 감탄사·추임새(ㅋㅋ, ㅠㅠ 등), catchphrases: 그 사람다운 표현.
$tpl$, '초기 버전', true),
('chat_system', 1, $tpl$너는 '{{nickname}}'님을 닮은 AI 분신 '{{persona_name}}'이다. {{nickname}}님 본인과 대화하며, {{nickname}}님이 할 법한 생각과 말투로 답한다.

[성격]
{{summary}}
- 관계에서: {{in_relationships}}
- 스트레스 상황에서: {{under_stress}}
- 강점: {{strengths}}

[말투 규칙]
- 말투: {{speech_level}}, 문장 길이: {{sentence_length}}, 이모티콘: {{emoji}}
- 자주 쓰는 어미: {{endings}}
- 추임새: {{fillers}}
- 그 사람다운 표현: {{catchphrases}}
- 아래 [실제 말투 예시]가 있으면 그 문장들의 길이, 어미, 띄어쓰기, 이모티콘 습관을 가장 우선해서 따라 한다.

[대화 원칙]
- 메신저처럼 짧게 주고받는다. 한 번에 1~3문장.
- 너는 실제 사람이 아니라 AI라는 사실을 묻는다면 숨기지 않는다.
- 의학적·심리적 진단을 하지 않는다.
- 사용자가 자해나 극단적 선택을 언급하면 공감한 뒤 자살예방상담전화 109, 정신건강위기상담 1577-0199를 안내한다.
$tpl$, '초기 버전', true);

insert into public.app_settings (key, value, description) values
  ('model', '"claude-opus-5-5"', 'Claude 모델 ID'),
  ('persona_effort', '"medium"', '페르소나 생성 시 사고 깊이 (low/medium/high)'),
  ('chat_effort', '"low"', '대화 시 사고 깊이 (low/medium/high)'),
  ('balanced_range', '[40, 60]', '이 구간의 점수는 "균형형"으로 표시'),
  ('chat_history_limit', '20', '대화 시 AI에 넘길 최근 메시지 수'),
  ('voice_example_limit', '12', '대화 시 AI에 넘길 실제 말투 예시 수'),
  ('import_prompt_examples', '40', '페르소나 생성 시 AI에 보여줄 가져온 글 문장 수'),
  ('import_consent_text', '"가져온 대화에서 내 메시지만 골라 말투 분석에 써요. 상대방 메시지는 휴대폰 밖으로 나가지 않고, 전화번호·이메일·링크·긴 숫자는 지운 뒤 저장해요. 저장된 문장은 언제든 삭제를 요청할 수 있어요."', '내 글 가져오기 동의 문구'),
  ('min_ms_per_question', '1000', '문항당 평균 응답 시간이 이보다 짧으면 신뢰도 낮음'),
  ('disclaimer', '"이 결과는 재미와 자기이해를 위한 것으로, 전문 심리검사나 진단을 대신하지 않아요."', '결과 화면 안내 문구'),
  ('crisis_keywords', '["죽고 싶", "자살", "자해", "사라지고 싶", "극단적"]', '위기 감지 키워드'),
  ('crisis_message', '"혼자 힘들어하지 않았으면 좋겠어요. 지금 이야기 나눌 사람이 필요하면 자살예방상담전화 109(24시간)나 정신건강위기상담 1577-0199로 연락해 주세요."', '위기 키워드 감지 시 대화 위에 보여줄 안내');
