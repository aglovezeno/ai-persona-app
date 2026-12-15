import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { fetchCurrentPersona } from '@/lib/api';
import type { Persona } from '@/lib/types';

export default function Home() {
  const theme = useTheme();
  const [persona, setPersona] = useState<Persona | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchCurrentPersona()
        .then((p) => {
          setPersona(p);
          setError(null);
        })
        .catch(() => setError('연결에 문제가 있어요. 잠시 후 다시 열어 주세요.'))
        .finally(() => setLoading(false));
    }, []),
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <ThemedText style={styles.eyebrow} themeColor="textSecondary">
          AI PERSONA
        </ThemedText>
        <ThemedText style={styles.title}>나를 닮은{'\n'}AI 만들기</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.lead}>
          심리검사와 내가 실제로 쓴 글로 내 성격과 말투를 닮은 AI 분신을 만들어요. 심리학 이론을 바탕으로 해요.
        </ThemedText>

        {loading ? (
          <ActivityIndicator style={{ marginTop: 40 }} />
        ) : persona ? (
          <View style={[styles.card, { backgroundColor: theme.accentSoft }]}>
            <ThemedText themeColor="textSecondary" type="small">
              나의 페르소나
            </ThemedText>
            <ThemedText style={styles.personaName}>{persona.card.name}</ThemedText>
            <ThemedText>{persona.card.tagline}</ThemedText>
            <Button title="대화하기" onPress={() => router.push('/chat')} style={{ marginTop: 20 }} />
            <Button
              title="결과 다시 보기"
              variant="secondary"
              onPress={() => router.push('/result')}
              style={{ marginTop: 10 }}
            />
            <Button
              title="검사 다시 하기"
              variant="secondary"
              onPress={() => router.push('/test')}
              style={{ marginTop: 10 }}
            />
          </View>
        ) : (
          <View style={{ marginTop: 32, gap: 12 }}>
            {error && <ThemedText themeColor="textSecondary">{error}</ThemedText>}
            <Step n={1} text="성격 질문 28개 + 대화 취향 2개 (약 4분)" />
            <Step n={2} text="상황별 답장 쓰기 (말투 테스트, 약 2분)" />
            <Step n={3} text="내 카톡·SNS 글 가져오기 (선택, 실제 말투 분석)" />
            <Step n={4} text="나를 닮은 AI와 대화하기" />
            <Button title="시작하기" onPress={() => router.push('/test')} style={{ marginTop: 16 }} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.step}>
      <View style={[styles.stepNum, { backgroundColor: theme.accentSoft }]}>
        <ThemedText style={{ color: theme.accent, fontWeight: '700' }}>{n}</ThemedText>
      </View>
      <ThemedText style={{ flex: 1 }}>{text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: 24, paddingTop: 48, maxWidth: 560, width: '100%', alignSelf: 'center' },
  eyebrow: { fontSize: 13, letterSpacing: 2, fontWeight: '700' },
  title: { fontSize: 36, lineHeight: 44, fontWeight: '800', marginTop: 8 },
  lead: { marginTop: 12 },
  card: { marginTop: 32, padding: 20, borderRadius: 20 },
  personaName: { fontSize: 26, lineHeight: 34, fontWeight: '800', marginVertical: 6 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepNum: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
