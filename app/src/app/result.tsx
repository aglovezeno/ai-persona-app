import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { fetchCurrentPersona, fetchResultExtras } from '@/lib/api';
import type { Indicator, Persona } from '@/lib/types';

export default function Result() {
  const theme = useTheme();
  const [persona, setPersona] = useState<Persona | null>(null);
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchCurrentPersona(), fetchResultExtras()])
      .then(([p, extras]) => {
        setPersona(p);
        setIndicators(extras.indicators.filter((i) => i.show_in_result));
        setDisclaimer(extras.disclaimer);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <ActivityIndicator style={{ flex: 1, backgroundColor: theme.background }} />;
  if (!persona) {
    return (
      <View style={[styles.container, { flex: 1, backgroundColor: theme.background }]}>
        <ThemedText>아직 페르소나가 없어요.</ThemedText>
        <Button title="검사 시작하기" onPress={() => router.replace('/test')} style={{ marginTop: 16 }} />
      </View>
    );
  }

  const { card } = persona;
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={[styles.hero, { backgroundColor: theme.accentSoft }]}>
          <ThemedText type="small" themeColor="textSecondary">
            나를 닮은 AI의 이름은
          </ThemedText>
          <ThemedText style={styles.name}>{card.name}</ThemedText>
          <ThemedText style={{ fontWeight: '600' }}>{card.tagline}</ThemedText>
        </View>

        {persona.reliability === 'low' && (
          <ThemedText themeColor="textSecondary" type="small" style={{ marginTop: 12 }}>
            답변이 아주 빠르거나 한쪽으로 몰려 있어서 결과가 덜 정확할 수 있어요. 여유 있을 때 다시 해보세요.
          </ThemedText>
        )}

        <ThemedText style={styles.body}>{card.summary}</ThemedText>

        <Section title="성향">
          {indicators.map((ind) => (
            <TraitBar key={ind.key} low={ind.low_label} high={ind.high_label} value={persona.scores[ind.key] ?? 50} />
          ))}
        </Section>

        <Section title="이런 점이 빛나요">
          {card.strengths.map((s) => (
            <Bullet key={s} text={s} />
          ))}
        </Section>
        <Section title="이런 점은 챙겨주세요">
          {card.cautions.map((s) => (
            <Bullet key={s} text={s} />
          ))}
        </Section>
        <Section title="관계 속의 나">
          <ThemedText>{card.in_relationships}</ThemedText>
        </Section>
        <Section title="스트레스 받을 때의 나">
          <ThemedText>{card.under_stress}</ThemedText>
        </Section>

        {!!disclaimer && (
          <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: 24 }}>
            {disclaimer}
          </ThemedText>
        )}
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <Button title="나를 닮은 AI와 대화하기" onPress={() => router.replace('/chat')} />
        <Button title="홈으로" variant="secondary" onPress={() => router.replace('/')} style={{ marginTop: 8 }} />
      </SafeAreaView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 28, gap: 8 }}>
      <ThemedText style={{ fontSize: 18, fontWeight: '800' }}>{title}</ThemedText>
      {children}
    </View>
  );
}

function Bullet({ text }: { text: string }) {
  return <ThemedText>• {text}</ThemedText>;
}

function TraitBar({ low, high, value }: { low: string; high: string; value: number }) {
  const theme = useTheme();
  return (
    <View style={{ marginBottom: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <ThemedText type="small" themeColor={value < 50 ? 'text' : 'textSecondary'}>
          {low}
        </ThemedText>
        <ThemedText type="small" themeColor={value >= 50 ? 'text' : 'textSecondary'}>
          {high}
        </ThemedText>
      </View>
      <View style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
        <View style={[styles.dot, { left: `${Math.min(96, Math.max(0, value - 2))}%`, backgroundColor: theme.accent }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingBottom: 40, maxWidth: 560, width: '100%', alignSelf: 'center' },
  hero: { padding: 24, borderRadius: 20 },
  name: { fontSize: 30, lineHeight: 40, fontWeight: '800', marginVertical: 6 },
  body: { marginTop: 20 },
  footer: { padding: 24, paddingTop: 8, maxWidth: 560, width: '100%', alignSelf: 'center' },
  track: { height: 8, borderRadius: 4, marginTop: 4, justifyContent: 'center' },
  dot: { position: 'absolute', width: 16, height: 16, borderRadius: 8 },
});
