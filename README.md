# 나를 닮은 AI (AI 페르소나 MVP)

심리학 이론(성격 5요인, 융 심리유형, 애착이론, 프로이트 방어기제)으로 성격을 파악하고, 상황 답장으로 말투를 학습해 "나를 닮은 AI"를 만드는 모바일 앱.

## 구성

| 폴더 | 내용 |
| --- | --- |
| `app/` | 모바일 앱 (Expo / React Native, iOS·Android·웹) |
| `admin/` | 백오피스 웹 (Vite + React): 문항, 상황 미션, 지표, 프롬프트, 설정, 사용자·대화 조회 |
| `supabase/migrations/` | DB 스키마와 권한(RLS) |
| `supabase/seed.sql` | 초기 지표 13개, 문항 30개, 상황 미션 7개, 프롬프트, 설정 |
| `supabase/functions/` | 서버 함수: `generate-persona`(점수 계산 + Claude로 페르소나 생성), `chat`(대화 + 말투 교정 저장) |

## 사용자 흐름

1. 닉네임 → 성격 문항 28개 + 대화 취향 2개 (5단계 탭)
2. 말투 테스트: 상황 7개에 평소처럼 답장 쓰기 (모든 사용자 공통 기준점, 건너뛰기 가능)
3. 내 글 가져오기 (선택): 카톡 내보내기 파일 또는 SNS 글 붙여넣기. **휴대폰 안에서** 파싱해 본인 메시지만 고르고, 전화번호·이메일·링크·긴 숫자를 지운 뒤 서버로 보낸다. 상대방 메시지는 전송하지 않는다.
4. 분석: 미션 답장과 실제 글의 말투 통계(길이, ㅋㅋ·ㅠㅠ·이모지, 질문, 존댓말 비율, 어미, 단어)를 성격 점수와 대조해 "왜 이렇게 대화하는지" 해석하고, 실제 글 통계를 우선으로 최종 말투 프로필을 만든다.
5. 결과: 페르소나 이름, 한 줄 요약, 성향 바, 말투 분석, 강점·주의점, 관계·스트레스 속의 나
6. 대화: 나를 닮은 AI와 채팅. 답이 나답지 않으면 길게 눌러 "나라면 이렇게 말해"로 고치면 다음 대화부터 반영

## 처음 설정하기

1. [Supabase](https://supabase.com)에서 새 프로젝트를 만든다. Authentication > Providers에서 **Anonymous sign-ins**를 켠다.
2. Supabase CLI로 연결하고 DB와 함수를 올린다.
   ```bash
   npx supabase login
   npx supabase link --project-ref <프로젝트 ref>
   npx supabase db push            # 스키마
   # 초기 데이터: Supabase 대시보드 SQL Editor에 supabase/seed.sql 내용을 붙여넣고 실행
   npx supabase secrets set ANTHROPIC_API_KEY=<Claude API 키>
   npx supabase functions deploy generate-persona
   npx supabase functions deploy chat
   ```
3. 앱: `app/.env.example`을 `app/.env`로 복사해 URL과 anon key를 넣고
   ```bash
   cd app && npm install && npx expo start
   ```
   휴대폰의 Expo Go 앱으로 QR을 찍으면 바로 실행된다.
4. 백오피스: `admin/.env.example`을 `admin/.env`로 복사해 같은 값을 넣고
   ```bash
   cd admin && npm install && npm run dev
   ```

### 관리자 등록

Supabase Authentication > Users에서 이메일 계정을 하나 만든 뒤 SQL Editor에서:

```sql
insert into public.admins (user_id) select id from auth.users where email = '관리자 이메일';
```

## 백오피스에서 바꿀 수 있는 것 (앱 재배포 없이 즉시 반영)

- 문항 문구, 순서, 역채점, 가중치, 켜기/끄기
- 말투 학습 상황 문구
- 지표 이름과 양쪽 끝 단어, 결과 화면 표시 여부
- 페르소나 생성 / 대화 지시문 (버전 기록, 되돌리기)
- 모델, 사고 깊이, 균형형 구간, 대화 기억 길이, 면책 문구, 위기 키워드와 안내 문구

대화 지시문을 바꾸면 **새로 만들어지는 페르소나부터** 적용된다.

## AI 모델

기본 `claude-opus-5-5`, 대화는 사고 깊이 `low`, 페르소나 생성은 `medium`. 백오피스 설정에서 바꿀 수 있다.
정책상 거절이 나면 서버 측 대체 모델(`fallbacks: "default"`)로 자동 재시도한다.

## 테스트

```bash
node --experimental-strip-types supabase/functions/_shared/scoring.test.mts      # 점수 계산
node --experimental-strip-types supabase/functions/_shared/voice-stats.test.mts  # 말투 통계
node --experimental-strip-types app/tests/import-text.test.mts                   # 카톡 파싱·개인정보 마스킹
cd app && npx tsc --noEmit
cd admin && npm run build
```

## 심리검사 출처와 라이선스

- Big Five 문항: [IPIP](https://ipip.ori.org/) (공개 도메인, 상업 이용 가능)을 한국어로 다듬음
- 융 표현 축: Big Five 점수에서 계산 (McCrae & Costa, 1989). MBTI 명칭·문항은 사용하지 않음
- 애착·방어기제 문항: 자체 제작, 검증된 척도 아님. ECR-R은 상업 이용 시 저자 허락 필요
