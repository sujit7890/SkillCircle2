// screens/NotesScreen.js
import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
  SafeAreaView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const initialNotes = [
  {
    id: '1',
    title: 'React Hooks Guide',
    author: 'Sujit',
    category: 'React',
    date: '2025-10-08',
    tags: ['Hooks', 'React'],
    description: 'A quick guide to React Hooks.',
    type: 'PDF',
    downloads: 128,
    likes: 24,
    verified: true,
    reputation: 4.6,
  },
  {
    id: '2',
    title: 'JavaScript ES6 Tricks',
    author: 'Anita',
    category: 'JavaScript',
    date: '2025-10-07',
    tags: ['ES6', 'JavaScript'],
    description: 'A list of useful ES6 tips and patterns.',
    type: 'DOCX',
    downloads: 84,
    likes: 11,
    verified: false,
    reputation: 3.8,
  },
];

export default function NotesScreen() {
  const navigation = useNavigation();
  const [notes] = useState(initialNotes);
  const [query, setQuery] = useState('');
  const [uploadPickerVisible, setUploadPickerVisible] = useState(false);

  // Chatbot state
  const [chatVisible, setChatVisible] = useState(false);
  const [messages, setMessages] = useState(() => []); // { id, role: 'user'|'assistant'|'system', text }
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatListRef = useRef(null);

  // Load saved chat history (optional)
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem('@notes_chat');
        if (raw) setMessages(JSON.parse(raw));
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  useEffect(() => {
    // persist chat
    AsyncStorage.setItem('@notes_chat', JSON.stringify(messages)).catch(() => {});
  }, [messages]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.author.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q) ||
        n.tags.join(' ').toLowerCase().includes(q)
    );
  }, [notes, query]);

  const openUploadPicker = () => setUploadPickerVisible(true);
  const closeUploadPicker = () => setUploadPickerVisible(false);

  const goToUploadNote = () => {
    closeUploadPicker();
    navigation.navigate('UploadNote');
  };
  const goToUploadTest = () => {
    closeUploadPicker();
    navigation.navigate('UploadTest');
  };

  const renderNote = ({ item }) => (
    <TouchableOpacity activeOpacity={0.95} style={styles.noteCard}>
      <View style={styles.noteHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.noteTitle}>{item.title}</Text>
          <Text style={styles.noteMeta}>
            {item.author} • {item.category} • {item.date}
          </Text>
        </View>

        <View style={styles.badgeWrap}>
          <Text style={styles.badgeText}>{item.type}</Text>
        </View>
      </View>

      <Text numberOfLines={3} style={styles.noteDesc}>
        {item.description}
      </Text>

      <View style={styles.noteFooter}>
        <Text style={styles.tags}>#{item.tags.join('  #')}</Text>
        <View style={styles.stats}>
          <Text style={styles.stat}>⬇ {item.downloads}</Text>
          <Text style={styles.stat}>❤️ {item.likes}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  // -----------------------
  // Chatbot: send message
  // -----------------------
  async function sendToAI(promptText) {
    // Basic safety: do not send empty messages
    if (!promptText || !promptText.trim()) return;

    const userMsg = { id: String(Date.now()), role: 'user', text: promptText.trim() };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setChatLoading(true);

    try {
      // --------- IMPORTANT SECURITY NOTE ----------
      // DO NOT embed your OpenAI API key directly in the mobile app. Instead:
      // 1) Create a small server endpoint (your backend) that holds the API key and forwards requests to OpenAI.
      // 2) Call that server from your app. Example endpoint: POST https://api.myserver.com/ai-chat
      //
      // For demo / local testing you can temporarily use the OpenAI REST API directly.
      //
      // Example using OpenAI Chat Completions (replace YOUR_OPENAI_KEY appropriately
      // but don't store it in the app in production).
      //
      // This demo uses a simple synchronous fetch to the Chat Completions endpoint.
      //
      // If you prefer another provider (Hugging Face Inference, Azure, Cohere), replace the fetch below.
      // --------------------------------------------

      const OPENAI_API_KEY = 'REPLACE_WITH_YOUR_KEY_OR_PROXY'; // <<-- replace or better: call your server

      // If you are using your own proxy server, set `endpoint` to that URL and include whatever body it expects.
      const endpoint = 'https://api.openai.com/v1/chat/completions';

      const body = {
        model: 'gpt-4o-mini', // example; change to a model you have access to
        messages: [
          // optional system message
          { role: 'system', content: 'You are a helpful assistant specialized in study notes and tests.' },
          // include history (light): last few messages
          ...messages.slice(-6).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.text })),
          { role: 'user', content: promptText.trim() },
        ],
        max_tokens: 400,
        temperature: 0.2,
      };

      // If the developer uses a proxy server, they should change the endpoint and headers accordingly.
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`AI API error: ${res.status} ${text}`);
      }

      const data = await res.json();

      // Response parsing (OpenAI Chat Completions)
      const aiText =
        data?.choices?.[0]?.message?.content ??
        (typeof data?.choices?.[0]?.text === 'string' ? data.choices[0].text : 'Sorry — no response.');

      const assistantMsg = { id: String(Date.now() + 1), role: 'assistant', text: aiText.trim() };
      setMessages((m) => [...m, assistantMsg]);
    } catch (err) {
      console.warn('AI call failed', err);
      // friendly fallback bot reply
      setMessages((m) => [
        ...m,
        { id: String(Date.now() + 2), role: 'assistant', text: "Couldn't reach the AI service. Try again or check your API/proxy." },
      ]);
    } finally {
      setChatLoading(false);
      // Scroll to bottom after a short delay
      setTimeout(() => chatListRef.current?.scrollToEnd?.({ animated: true }), 250);
    }
  }

  // helper to handle Enter/send
  const handleSend = () => sendToAI(input);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>Notes</Text>

      <Text style={styles.sub}>Browse community notes or upload yours</Text>

      <View style={styles.controlsRow}>
        <TextInput
          placeholder="Search titles, authors, tags..."
          placeholderTextColor="#9fb0d9"
          value={query}
          onChangeText={setQuery}
          style={styles.searchInput}
        />

        {/* Single Upload button */}
        <TouchableOpacity style={styles.uploadBtn} onPress={openUploadPicker} accessibilityLabel="Upload">
          <Text style={styles.uploadBtnText}>Upload</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredNotes}
        renderItem={renderNote}
        keyExtractor={(i) => i.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 28, paddingTop: 8 }}
      />

      {/* Upload choice modal */}
      <Modal visible={uploadPickerVisible} transparent animationType="fade" onRequestClose={closeUploadPicker}>
        <Pressable style={styles.modalBackdrop} onPress={closeUploadPicker}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Upload</Text>
            <Text style={styles.modalSub}>Choose what you want to upload</Text>

            <TouchableOpacity style={styles.modalOption} onPress={goToUploadNote}>
              <Text style={styles.modalOptionTitle}>Upload Note</Text>
              <Text style={styles.modalOptionSub}>PDF, DOCX, PPT — add tags & description</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.modalOption} onPress={goToUploadTest}>
              <Text style={styles.modalOptionTitle}>Upload Test</Text>
              <Text style={styles.modalOptionSub}>Create MCQ tests for the community</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.modalCloseBtn} onPress={closeUploadPicker}>
              <Text style={styles.modalCloseText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* Floating Chat Button */}
      <TouchableOpacity
        style={styles.chatFab}
        onPress={() => setChatVisible(true)}
        accessibilityLabel="Open assistant"
      >
        <Ionicons name="chatbubble-ellipses" size={22} color="#fff" />
      </TouchableOpacity>

      {/* Chat Modal */}
      <Modal visible={chatVisible} animationType="slide" onRequestClose={() => setChatVisible(false)}>
        <SafeAreaView style={styles.chatSafe}>
          <View style={styles.chatHeader}>
            <TouchableOpacity onPress={() => setChatVisible(false)}>
              <Ionicons name="chevron-down" size={22} color="#eaf1ff" />
            </TouchableOpacity>
            <Text style={styles.chatTitle}>Notes Assistant</Text>
            <TouchableOpacity
              onPress={() => {
                setMessages([]);
                AsyncStorage.removeItem('@notes_chat').catch(() => {});
              }}
            >
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.chatBody}>
            {/* message list */}
            <FlatList
              ref={chatListRef}
              data={messages}
              keyExtractor={(m) => m.id}
              renderItem={({ item }) => (
                <View style={[styles.msgRow, item.role === 'assistant' ? styles.msgAssistant : styles.msgUser]}>
                  <Text style={styles.msgText}>{item.text}</Text>
                </View>
              )}
              contentContainerStyle={{ padding: 12 }}
              showsVerticalScrollIndicator={false}
            />
          </View>

          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={styles.chatInputRow}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Ask the assistant about notes, tags, or tests..."
                placeholderTextColor="#9fb0d9"
                style={styles.chatInput}
                multiline
              />
              <TouchableOpacity
                style={[styles.chatSend, chatLoading && { opacity: 0.6 }]}
                onPress={handleSend}
                disabled={chatLoading}
              >
                {chatLoading ? <ActivityIndicator color="#071428" /> : <Ionicons name="send" size={18} color="#071428" />}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

/* blue-themed styles */
const BLUE = {
  bg: '#07172A',
  card: '#061226',
  soft: '#08223A',
  primary: '#2B7BFF',
  primaryDark: '#1f5fd6',
  text: '#EAF1FF',
  muted: '#9fb0d9',
  accent: '#70A8FF',
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BLUE.bg, padding: 16 },
  heading: { color: BLUE.text, fontSize: 28, fontWeight: '800', marginBottom: 2 },
  sub: { color: BLUE.muted, marginBottom: 12 },

  controlsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  searchInput: {
    flex: 1,
    backgroundColor: BLUE.soft,
    color: BLUE.text,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    marginRight: 10,
  },
  uploadBtn: {
    backgroundColor: BLUE.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
    shadowColor: BLUE.primary,
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  uploadBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },

  noteCard: {
    backgroundColor: BLUE.card,
    padding: 14,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#0b2340',
  },
  noteHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  noteTitle: { color: BLUE.text, fontWeight: '800', fontSize: 16, marginBottom: 4 },
  noteMeta: { color: BLUE.muted, fontSize: 12 },

  badgeWrap: {
    backgroundColor: BLUE.soft,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    marginLeft: 12,
  },
  badgeText: { color: BLUE.accent, fontWeight: '700', fontSize: 12 },

  noteDesc: { color: '#cfe5ff', fontSize: 14, marginBottom: 10 },
  noteFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tags: { color: BLUE.accent, fontSize: 12 },
  stats: { flexDirection: 'row' },
  stat: { color: BLUE.muted, marginLeft: 12, fontSize: 12 },

  /* modal */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(6,12,22,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: BLUE.card,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#08263f',
  },
  modalTitle: { color: BLUE.text, fontSize: 20, fontWeight: '800', marginBottom: 4 },
  modalSub: { color: BLUE.muted, marginBottom: 12 },

  modalOption: {
    backgroundColor: '#052338',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#07304b',
  },
  modalOptionTitle: { color: BLUE.primary, fontWeight: '800', fontSize: 15 },
  modalOptionSub: { color: BLUE.muted, marginTop: 4, fontSize: 12 },

  modalCloseBtn: {
    marginTop: 6,
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  modalCloseText: { color: BLUE.muted, fontWeight: '700' },

  /* chat button */
  chatFab: {
    position: 'absolute',
    right: 18,
    bottom: 28,
    backgroundColor: BLUE.primary,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: BLUE.primary,
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },

  /* chat modal */
  chatSafe: { flex: 1, backgroundColor: BLUE.bg },
  chatHeader: {
    height: 64,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#071b33',
  },
  chatTitle: { color: '#eaf1ff', fontWeight: '800', fontSize: 16 },
  clearText: { color: BLUE.muted },

  chatBody: { flex: 1, backgroundColor: '#051424' },

  msgRow: {
    marginVertical: 6,
    marginHorizontal: 12,
    padding: 12,
    borderRadius: 12,
    maxWidth: '86%',
  },
  msgUser: { backgroundColor: '#0b2a54', alignSelf: 'flex-end' },
  msgAssistant: { backgroundColor: '#062033', alignSelf: 'flex-start' },
  msgText: { color: '#eaf1ff' },

  chatInputRow: {
    flexDirection: 'row',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#071b33',
    backgroundColor: '#041224',
  },
  chatInput: {
    flex: 1,
    backgroundColor: '#071b33',
    color: '#eaf1ff',
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    borderRadius: 10,
    marginRight: 8,
  },
  chatSend: {
    backgroundColor: '#70A8FF',
    width: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
