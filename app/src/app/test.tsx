import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { fetchTest, generatePersona } from '@/lib/api';
import type { Answer, Question, Scenario } from '@/lib/types';

const LIKERT = [
  { value: 1, label: '전혀 아니다' },
  { value: 2, label: '아닌 편' },
  { value: 3, label: '보통' },
  { value: 4, label: '그런 편' },
  { value: 5, label: '완전 나다' },
];

const CHEERS: Record<number, string> = { 10: '벌써 1/3 왔어요!', 20: '절반 넘었어요. 거의 다 왔어요!' };

type Phase = 'loading' | 'nickname' | 'questions' | 'voice' | 'generating' | 'error';

export default function TestScreen() {
  const theme = useTheme();
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState('');
  const [nickname, setNickname] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [voiceIndex, setVoiceIndex] = useState(0);
  const [voice, setVoice] = useState<Record<number, string>>({});
  const shownAt = useRef(Date.now());

  useEffect(() => {
    fetchTest()
      .then(({ questions, scenarios }) => {
        setQuestions(questions);
        setScenarios(scenarios);
        setPhase('nickname');
      })
      .catch(() => {
        setError('질문을 불러오지 못했어요.');
        setPhase('error');
      });
  }, []);

  useEffect(() => {
    shownAt.current = Date.now();
  }, [index, phase]);

  function answer(value: number | string) {
    const q = questions[index];
    const next = [...answers.filter((a) => a.question_id !== q.id), { question_id: q.id, value, ms: Date.now() - shownAt.current }];
    setAnswers(next);
    if (index + 1 < questions.length) setIndex(index + 1);
    else if (scenarios.length) setPhase('voice');
    else submit(next, voice);
  }

  function nextVoice() {
    if (voiceIndex + 1 < scenarios.length) setVoiceIndex(voiceIndex + 1);
    else submit(answers, voice);
  }

  async function submit(finalAnswers: Answer[], finalVoice: Record<number, string>) {
    setPhase('generating');
    try {
      await generatePersona({
        nickname,
        answers: finalAnswers,
        voice: Object.entries(finalVoice).map(([id, content]) => ({ scenario_id: Number(id), content })),
      });
      router.replace('/result');
    } catch (e) {
      setError(e instanceof Error ? e.message : '문제가 생겼어요.');
      setPhase('error');
    }
  }

  const bg = { backgroundColor: theme.background };

  if (phase === 'loading' || phase === 'generating') {
    return (
      <View style={[styles.center, bg]}>
        <ActivityIndicator size="large" color={theme.accent} />
        {phase === 'generating' && (
          <>
            <ThemedText style={styles.genTitle}>나를 닮은 AI를 만드는 중...</ThemedText>
            <ThemedText themeColor="textSecondary">성격과 말투를 분석하고 있어요 (10~30초)</ThemedText>
          </>
        )}
      </View>
    );
  }

  if (phase === 'error') {
    return (
      <View style={[styles.center, bg, { padding: 24 }]}>
        <ThemedText style={{ textAlign: 'center' }}>{error}</ThemedText>
        <Button
          title="다시 시도"
          onPress={() => (answers.length >= questions.length && questions.length ? submit(answers, voice) : router.back())}
          style={{ marginTop: 20, alignSelf: 'stretch' }}
        />
      </View>
    );
  }

  if (phase === 'nickname') {
    return (
      <KeyboardAvoidingView style={[styles.flex, bg]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.body}>
          <ThemedText style={styles.question}>뭐라고 불러드릴까요?</ThemedText>
          <TextInput
            value={nickname}
            onChangeText={setNickname}
            placeholder="닉네임"
            placeholderTextColor={theme.textSecondary}
            maxLength={20}
            autoFocus
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
          <ThemedText themeColor="textSecondary" type="small">
            정답은 없어요. 떠오르는 대로 빠르게 답할수록 더 정확해요.
          </ThemedText>
        </View>
        <SafeAreaView edges={['bottom']} style={styles.footer}>
          <Button title="시작" disabled={!nickname.trim()} onPress={() => setPhase('questions')} />
        </SafeAreaView>
      </KeyboardAvoidingView>
    );
  }

  if (phase === 'voice') {
    const s = scenarios[voiceIndex];
    const text = voice[s.id] ?? '';
    return (
      <KeyboardAvoidingView style={[styles.flex, bg]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Progress value={(voiceIndex + 1) / scenarios.length} label={`말투 학습 ${voiceIndex + 1}/${scenarios.length}`} />
          {voiceIndex === 0 && (
            <ThemedText themeColor="textSecondary" style={{ marginTop: 16 }}>
              이제 평소 카톡하듯 답장을 써 주세요. 맞춤법, ㅋㅋ, 이모티콘 모두 평소 그대로가 좋아요.
            </ThemedText>
          )}
          <ThemedText themeColor="textSecondary" style={{ marginTop: 24 }}>
            {s.situation}
          </ThemedText>
          <View style={[styles.bubble, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText>{s.message}</ThemedText>
          </View>
          <TextInput
            value={text}
            onChangeText={(t) => setVoice({ ...voice, [s.id]: t })}
            placeholder="나라면 이렇게 답할래요"
            placeholderTextColor={theme.textSecondary}
            multiline
            maxLength={300}
            autoFocus
            style={[styles.input, styles.multiline, { color: theme.text, borderColor: theme.border }]}
          />
        </ScrollView>
        <SafeAreaView edges={['bottom']} style={[styles.footer, { flexDirection: 'row', gap: 10 }]}>
          <Button title="건너뛰기" variant="secondary" onPress={nextVoice} style={{ flex: 1 }} />
          <Button title="다음" disabled={!text.trim()} onPress={nextVoice} style={{ flex: 2 }} />
        </SafeAreaView>
      </KeyboardAvoidingView>
    );
  }

  const q = questions[index];
  const cheer = CHEERS[index];
  return (
    <View style={[styles.flex, bg]}>
      <View style={styles.body}>
        <Progress value={(index + 1) / questions.length} label={`${index + 1} / ${questions.length}`} />
        {cheer && (
          <ThemedText style={{ color: theme.accent, marginTop: 12, fontWeight: '700' }}>{cheer}</ThemedText>
        )}
        <ThemedText style={[styles.question, { marginTop: cheer ? 12 : 40 }]}>{q.text}</ThemedText>
        <View style={{ gap: 10, marginTop: 24 }}>
          {q.kind === 'choice'
            ? (q.options ?? []).map((o) => <Choice key={o.value} label={o.label} onPress={() => answer(o.value)} />)
            : LIKERT.map((o) => <Choice key={o.value} label={o.label} onPress={() => answer(o.value)} />)}
        </View>
      </View>
      {index > 0 && (
        <SafeAreaView edges={['bottom']} style={styles.footer}>
          <Button title="이전 질문" variant="secondary" onPress={() => setIndex(index - 1)} />
        </SafeAreaView>
      )}
    </View>
  );
}

function Choice({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        { borderColor: pressed ? theme.accent : theme.border, backgroundColor: pressed ? theme.accentSoft : 'transparent' },
      ]}>
      <ThemedText>{label}</ThemedText>
    </Pressable>
  );
}

function Progress({ value, label }: { value: number; label: string }) {
  const theme = useTheme();
  return (
    <View>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
        <View style={[styles.fill, { width: `${Math.round(value * 100)}%`, backgroundColor: theme.accent }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  body: { padding: 24, maxWidth: 560, width: '100%', alignSelf: 'center' },
  footer: { padding: 24, paddingTop: 8, maxWidth: 560, width: '100%', alignSelf: 'center' },
  question: { fontSize: 24, lineHeight: 34, fontWeight: '700' },
  genTitle: { fontSize: 20, fontWeight: '700', marginTop: 16 },
  input: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 16, marginVertical: 16 },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  bubble: { alignSelf: 'flex-start', padding: 14, borderRadius: 16, borderTopLeftRadius: 4, marginTop: 8, maxWidth: '85%' },
  choice: { borderWidth: 1.5, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18 },
  track: { height: 6, borderRadius: 3, marginTop: 6, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
});
