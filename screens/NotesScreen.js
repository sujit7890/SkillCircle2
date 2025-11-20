// screens/NotesScreen.js
import React, { useMemo, useState, useRef } from 'react';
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
  KeyboardAvoidingView,
  SafeAreaView,
  FlatList as RNFlatList,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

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
  {
    id: '3',
    title: 'Mobile UX Checklist',
    author: 'Maya',
    category: 'UX',
    date: '2025-10-05',
    tags: ['UX', 'Mobile'],
    description: 'Checklist for designing thumb-friendly mobile interfaces.',
    type: 'PPT',
    downloads: 42,
    likes: 9,
    verified: true,
    reputation: 4.2,
  },
];

export default function NotesScreen() {
  const navigation = useNavigation();
  const [notes] = useState(initialNotes);
  const [query, setQuery] = useState('');
  const [uploadPickerVisible, setUploadPickerVisible] = useState(false);

  // Chatbot modal state
  const [chatVisible, setChatVisible] = useState(false);
  const [messages, setMessages] = useState([
    { id: 'm1', from: 'bot', text: 'Hi! I\'m SkillBot — ask me about notes or tests.' },
  ]);
  const [input, setInput] = useState('');
  const msgIdRef = useRef(2);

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

  // Chatbot: very small rule-based responder
  const sendMessage = (text) => {
    if (!text.trim()) return;
    const id = `m${msgIdRef.current++}`;
    const userMsg = { id, from: 'user', text: text.trim() };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    // Respond (simulate delay)
    setTimeout(() => {
      const reply = botReply(text.trim().toLowerCase());
      const botId = `m${msgIdRef.current++}`;
      setMessages((m) => [...m, { id: botId, from: 'bot', text: reply }]);
    }, 450);
  };

  // Simple bot logic (replace/extend as needed)
  const botReply = (msg) => {
    if (msg.includes('upload') || msg.includes('how to upload')) {
      return 'Tap Upload → choose "Upload Note" or "Upload Test". Notes accept PDF/DOCX/PPT.';
    }
    if (msg.includes('react') || msg.includes('hooks')) {
      return 'Check "React Hooks Guide" — it covers useState, useEffect and custom hooks.';
    }
    if (msg.includes('test') || msg.includes('mcq')) {
      return 'Open "Upload Test" to create MCQs. You can set level and add multiple questions.';
    }
    if (msg.includes('hello') || msg.includes('hi')) return 'Hey — how can I help today?';
    if (msg.length < 10) return 'Could you add a little more detail so I can help better?';
    return `I found no direct answer — try "how to upload" or ask about a specific note.`;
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

        <TouchableOpacity style={styles.uploadBtn} onPress={openUploadPicker} accessibilityLabel="Upload">
          <Text style={styles.uploadBtnText}>Upload</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredNotes}
        renderItem={renderNote}
        keyExtractor={(i) => i.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120, paddingTop: 8 }}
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

      {/* Chatbot floating button */}
      <TouchableOpacity style={styles.chatFab} onPress={() => setChatVisible(true)} accessibilityLabel="Open chat">
        <Text style={styles.chatFabText}>💬</Text>
      </TouchableOpacity>

      {/* Chat modal */}
      <Modal visible={chatVisible} animationType="slide" onRequestClose={() => setChatVisible(false)}>
        <SafeAreaView style={styles.chatContainer}>
          <View style={styles.chatHeader}>
            <Text style={styles.chatTitle}>SkillBot</Text>
            <TouchableOpacity onPress={() => setChatVisible(false)}><Text style={styles.chatClose}>Close</Text></TouchableOpacity>
          </View>

          {/* message list */}
          <RNFlatList
            data={messages}
            keyExtractor={(m) => m.id}
            style={{ flex: 1, paddingHorizontal: 12 }}
            contentContainerStyle={{ paddingVertical: 12 }}
            renderItem={({ item }) => (
              <View style={[styles.msgRow, item.from === 'bot' ? styles.botRow : styles.userRow]}>
                <Text style={[styles.msgText, item.from === 'bot' ? styles.botText : styles.userText]}>{item.text}</Text>
              </View>
            )}
          />

          {/* input */}
          <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', android: undefined })}>
            <View style={styles.chatInputRow}>
              <TextInput
                placeholder="Ask SkillBot about notes, uploads or tests..."
                placeholderTextColor="#7a8fb6"
                value={input}
                onChangeText={setInput}
                style={styles.chatInput}
              />
              <TouchableOpacity style={styles.chatSend} onPress={() => sendMessage(input)}>
                <Text style={{ color: '#fff', fontWeight: '800' }}>Send</Text>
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

  /* chat FAB */
  chatFab: {
    position: 'absolute',
    right: 18,
    bottom: 26,
    width: 58,
    height: 58,
    borderRadius: 58,
    backgroundColor: BLUE.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: BLUE.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  chatFabText: { fontSize: 22 },

  /* chat modal */
  chatContainer: { flex: 1, backgroundColor: BLUE.bg },
  chatHeader: {
    height: 64,
    borderBottomWidth: 1,
    borderBottomColor: '#042034',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chatTitle: { color: BLUE.text, fontSize: 18, fontWeight: '800' },
  chatClose: { color: BLUE.muted, fontWeight: '700' },

  msgRow: {
    marginVertical: 6,
    padding: 10,
    borderRadius: 10,
    maxWidth: '82%',
  },
  botRow: { backgroundColor: '#05223a', alignSelf: 'flex-start' },
  userRow: { backgroundColor: '#183a6b', alignSelf: 'flex-end' },
  msgText: { color: '#e6f0ff', fontSize: 14 },
  botText: {},
  userText: {},

  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#042034',
    backgroundColor: BLUE.soft,
  },
  chatInput: {
    flex: 1,
    backgroundColor: '#071a2d',
    color: '#eaf1ff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    marginRight: 8,
  },
  chatSend: {
    backgroundColor: BLUE.primaryDark,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
});
