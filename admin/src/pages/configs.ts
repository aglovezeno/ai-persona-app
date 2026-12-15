export type Field = {
  key: string;
  label: string;
  type: 'text' | 'longtext' | 'number' | 'bool' | 'json' | 'select';
  options?: string[];
  width?: number;
};

export type TableConfig = {
  table: string;
  title: string;
  description: string;
  pk: string;
  orderBy: string;
  fields: Field[];
  newRow: Record<string, unknown>;
  canDelete: boolean;
};

export const questionConfig: TableConfig = {
  table: 'questions',
  title: '검사 문항',
  description:
    '앱에 보이는 질문이에요. 순서(sort)대로 나오고, 끄면(active) 바로 앱에서 빠져요. 역채점은 "그렇다"일수록 점수가 낮아지는 문항이에요.',
  pk: 'id',
  orderBy: 'sort',
  fields: [
    { key: 'sort', label: '순서', type: 'number', width: 70 },
    { key: 'text', label: '문항', type: 'longtext' },
    { key: 'kind', label: '유형', type: 'select', options: ['likert', 'choice'], width: 100 },
    { key: 'indicator_key', label: '지표', type: 'text', width: 150 },
    { key: 'reverse', label: '역채점', type: 'bool', width: 70 },
    { key: 'weight', label: '가중치', type: 'number', width: 80 },
    { key: 'pref_key', label: '선호 키', type: 'text', width: 120 },
    { key: 'options', label: '선택지(JSON)', type: 'json' },
    { key: 'active', label: '사용', type: 'bool', width: 60 },
  ],
  newRow: { kind: 'likert', text: '새 문항', weight: 1, sort: 99, active: false, reverse: false },
  canDelete: true,
};

export const scenarioConfig: TableConfig = {
  table: 'scenarios',
  title: '말투 학습 상황',
  description: '검사 후 사용자가 직접 답장을 쓰는 상황이에요. 답장 문장이 페르소나 말투의 원본이 돼요.',
  pk: 'id',
  orderBy: 'sort',
  fields: [
    { key: 'sort', label: '순서', type: 'number', width: 70 },
    { key: 'situation', label: '상황 설명', type: 'text' },
    { key: 'message', label: '상대 메시지', type: 'longtext' },
    { key: 'active', label: '사용', type: 'bool', width: 60 },
  ],
  newRow: { situation: '친구에게 카톡이 왔어요', message: '새 메시지', sort: 99, active: false },
  canDelete: true,
};

export const indicatorConfig: TableConfig = {
  table: 'indicators',
  title: '심리 지표',
  description:
    '내부 점수 체계예요. 이름과 양쪽 끝 단어는 결과 화면과 AI 프롬프트에 쓰여요. "결과 표시"를 켜면 결과 화면 성향 바에 나와요.',
  pk: 'key',
  orderBy: 'sort',
  fields: [
    { key: 'key', label: '키', type: 'text', width: 150 },
    { key: 'name_ko', label: '이름', type: 'text', width: 120 },
    { key: 'layer', label: '층', type: 'text', width: 100 },
    { key: 'low_label', label: '낮은 쪽', type: 'text', width: 110 },
    { key: 'high_label', label: '높은 쪽', type: 'text', width: 110 },
    { key: 'description', label: '설명', type: 'longtext' },
    { key: 'derived_from', label: '계산 근거', type: 'text', width: 130 },
    { key: 'show_in_result', label: '결과 표시', type: 'bool', width: 70 },
  ],
  newRow: {},
  canDelete: false,
};
