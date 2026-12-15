import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { correctMessage, fetchCurrentPersona, fetchMessages, sendMessage } from '@/lib/api';
import type { ChatMessage, Persona } from '@/lib/types';

export default function Chat() {
  const theme = useTheme();
  const [persona, setPersona] = useState<Persona | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [editText, setEditText] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    fetchCurrentPersona().then(async (p) => {
      setPersona(p);
      if (p) setMessages(await fetchMessages(p.id));
    });
  }, []);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    setSending(true);
    const temp: ChatMessage = { id: -Date.now(), role: 'user', content: text, created_at: new Date().toISOString() };
    setMessages((m) => [...m, temp]);
    try {
      const { reply, crisis_message } = await sendMessage(text);
      setMessages((m) => [...m, reply]);
      if (crisis_message) setNotice(crisis_message);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : '전송하지 못했어요.');
    } finally {
      setSending(false);
    }
  }

  async function saveCorrection() {
    if (!editing || !editText.trim()) return;
    const content = editText.trim();
    try {
      await correctMessage(editing.id, content);
      setMessages((m) => m.map((x) => (x.id === editing.id ? { ...x, content } : x)));
      setNotice('고마워요! 이 말투를 기억해서 다음부터 더 닮게 말할게요.');
    } catch (e) {
      setNotice(e instanceof Error ? e.message : '저장하지 못했어요.');
    }
    setEditing(null);
  }

  if (!persona) return <ActivityIndicator style={{ flex: 1, backgroundColor: theme.background }} />;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      {notice && (
        <Pressable onPress={() => setNotice(null)} style={[styles.notice, { backgroundColor: theme.accentSoft }]}>
          <ThemedText type="small">{notice}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            눌러서 닫기
          </ThemedText>
        </Pressable>
      )}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListHeaderComponent={
          <ThemedText themeColor="textSecondary" type="small" style={styles.intro}>
            {persona.card.name}와 대화해 보세요. 답장이 나답지 않으면 길게 눌러 "나라면 이렇게 말해"로 고쳐 주세요.
          </ThemedText>
        }
        renderItem={({ item }) => {
          const mine = item.role === 'user';
          return (
            <Pressable
              onLongPress={() => {
                if (mine || item.id < 0) return;
                setEditing(item);
                setEditText(item.content);
              }}
              style={[
                styles.bubble,
                mine
                  ? { alignSelf: 'flex-end', backgroundColor: theme.accent, borderTopRightRadius: 4 }
                  : { alignSelf: 'flex-start', backgroundColor: theme.backgroundElement, borderTopLeftRadius: 4 },
              ]}>
              <ThemedText style={mine ? { color: theme.onAccent } : undefined}>{item.content}</ThemedText>
            </Pressable>
          );
        }}
        ListFooterComponent={sending ? <ActivityIndicator style={{ alignSelf: "flex-start", margin: 12 }} /> : undefined}
      />
      <SafeAreaView edges={['bottom']} style={[styles.composer, { borderTopColor: theme.border }]}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="메시지 보내기"
          placeholderTextColor={theme.textSecondary}
          multiline
          maxLength={2000}
          style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        />
        <Button title="전송" onPress={send} disabled={!input.trim()} loading={sending} style={{ minHeight: 44 }} />
      </SafeAreaView>

      <Modal visible={!!editing} transparent animationType="slide" onRequestClose={() => setEditing(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modal, { backgroundColor: theme.background }]}>
            <ThemedText style={{ fontSize: 18, fontWeight: '800' }}>나라면 이렇게 말해</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              내가 실제로 보낼 것 같은 문장으로 고쳐 주세요. 다음 대화부터 반영돼요.
            </ThemedText>
            <TextInput
              value={editText}
              onChangeText={setEditText}
              multiline
              autoFocus
              maxLength={500}
              style={[styles.editInput, { color: theme.text, borderColor: theme.border }]}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button title="취소" variant="secondary" onPress={() => setEditing(null)} style={{ flex: 1 }} />
              <Button title="저장" onPress={saveCorrection} disabled={!editText.trim()} style={{ flex: 2 }} />
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 8, maxWidth: 640, width: '100%', alignSelf: 'center' },
  intro: { textAlign: 'center', marginBottom: 12 },
  bubble: { maxWidth: '80%', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18 },
  notice: { margin: 12, padding: 12, borderRadius: 12, gap: 4 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, fontSize: 16 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modal: { padding: 24, gap: 12, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  editInput: { borderWidth: 1, borderRadius: 12, padding: 14, minHeight: 90, fontSize: 16, textAlignVertical: 'top' },
});
