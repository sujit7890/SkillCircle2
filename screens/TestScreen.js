// screens/TestScreen.js
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Animated,
  SafeAreaView,
  StatusBar,
  TextInput,
  Modal,
  Pressable,
  Platform,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';

const { width: SCREEN_W } = Dimensions.get('window');

const TESTS = [
  {
    id: 'react-basics',
    name: 'React Basics',
    field: 'Frontend',
    level: 'Beginner',
    date: '2025-10-10',
    questions: [
      { id: 'q1', text: 'What does JSX stand for?', options: ['JavaScript XML', 'JavaScript eXtended', 'JSON Styled eXtension', 'Java Source eXchange'], correctIndex: 0 },
      { id: 'q2', text: 'Which hook is used to manage state in functional components?', options: ['useEffect', 'useState', 'useReducer', 'useContext'], correctIndex: 1 },
      { id: 'q3', text: 'What prop should you use for list keys?', options: ['index', 'key', 'id', 'name'], correctIndex: 1 },
    ],
  },
  {
    id: 'js-quiz',
    name: 'JavaScript Quiz',
    field: 'Core',
    level: 'Intermediate',
    date: '2025-10-12',
    questions: [
      { id: 'q1', text: 'Which of the following is NOT a primitive in JS?', options: ['String', 'Number', 'Object', 'Boolean'], correctIndex: 2 },
      { id: 'q2', text: 'What does === do?', options: ['Assignment', 'Strict equality', 'Type conversion', 'Loose equality'], correctIndex: 1 },
      { id: 'q3', text: 'Which method creates a new array by transforming items?', options: ['filter', 'reduce', 'map', 'forEach'], correctIndex: 2 },
    ],
  },
  {
    id: 'css-challenge',
    name: 'CSS Challenge',
    field: 'Design',
    level: 'Advanced',
    date: '2025-10-15',
    questions: [
      { id: 'q1', text: 'Which property controls the spacing between letters?', options: ['line-height', 'letter-spacing', 'word-spacing', 'text-indent'], correctIndex: 1 },
      { id: 'q2', text: 'How do you make a grid container?', options: ['display: block;', 'display: inline-grid;', 'display: grid;', 'display: flex;'], correctIndex: 2 },
      { id: 'q3', text: 'Which unit is relative to viewport width?', options: ['em', 'rem', 'vw', 'vh'], correctIndex: 2 },
    ],
  },
];

const levelColor = (level) => {
  switch ((level || '').toLowerCase()) {
    case 'beginner': return '#4ade80';
    case 'intermediate': return '#60a5fa';
    case 'advanced': return '#fb923c';
    default: return '#94a3b8';
  }
};

export default function TestScreen() {
  const navigation = useNavigation();

  // local state
  const [query, setQuery] = useState('');
  const [data, setData] = useState(TESTS);
  const [preview, setPreview] = useState(null);

  // animation refs: one Animated set per item
  const animRefs = useRef({});
  const pulse = useRef(new Animated.Value(1)).current;
  const mounted = useRef(false);

  useEffect(() => {
    // ensure anim values for each item
    TESTS.forEach((t, i) => {
      if (!animRefs.current[t.id]) {
        animRefs.current[t.id] = {
          translateY: new Animated.Value(26),
          opacity: new Animated.Value(0),
          pressScale: new Animated.Value(1),
          progress: new Animated.Value(0),
        };
      }
    });

    // entrance stagger
    const sequences = TESTS.map((t, i) =>
      Animated.parallel([
        Animated.timing(animRefs.current[t.id].translateY, { toValue: 0, duration: 420, delay: i * 80, useNativeDriver: true }),
        Animated.timing(animRefs.current[t.id].opacity, { toValue: 1, duration: 420, delay: i * 80, useNativeDriver: true }),
        Animated.timing(animRefs.current[t.id].progress, { toValue: (t.questions.length / 10) * 100, duration: 600, delay: i * 120, useNativeDriver: false }),
      ])
    );
    Animated.stagger(60, sequences).start(() => { mounted.current = true; });

    // badge pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.06, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1.0, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, [pulse]);

  // search filter
  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (!q) setData(TESTS);
    else {
      setData(TESTS.filter(t =>
        t.name.toLowerCase().includes(q) ||
        t.field.toLowerCase().includes(q) ||
        t.level.toLowerCase().includes(q)
      ));
    }
  }, [query]);

  const onPressIn = (id) => {
    const v = animRefs.current[id]?.pressScale;
    if (v) Animated.spring(v, { toValue: 0.985, friction: 8, useNativeDriver: true }).start();
  };
  const onPressOut = (id) => {
    const v = animRefs.current[id]?.pressScale;
    if (v) Animated.spring(v, { toValue: 1, friction: 8, useNativeDriver: true }).start();
  };

  // navigation preserved as you had it
  const handleTakeTest = (test) => {
    let nav = navigation;
    while (nav && typeof nav.getParent === 'function') {
      const parent = nav.getParent();
      if (!parent) break;
      nav = parent;
    }
    try { nav.navigate('TestAttempt', { test }); }
    catch (err) { navigation.navigate('TestAttempt', { test }); }
  };

  const renderItem = ({ item, index }) => {
    const anim = animRefs.current[item.id] || {
      translateY: new Animated.Value(0),
      opacity: new Animated.Value(1),
      pressScale: new Animated.Value(1),
      progress: new Animated.Value(0),
    };

    const progressPercent = anim.progress.interpolate ? anim.progress.interpolate({
      inputRange: [0, 100],
      outputRange: ['0%', '100%'],
    }) : '0%';

    return (
      <Animated.View
        style={[
          styles.cardWrap,
          {
            transform: [{ translateY: anim.translateY }, { scale: anim.pressScale }],
            opacity: anim.opacity,
            width: SCREEN_W * 0.94,
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.95}
          onPress={() => handleTakeTest(item)}
          onPressIn={() => onPressIn(item.id)}
          onPressOut={() => onPressOut(item.id)}
          style={styles.card}
        >
          <View style={styles.left}>
            <View style={styles.iconCircle}>
              <Ionicons name="clipboard-outline" size={20} color="#fff" />
            </View>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.title}>{item.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                <Text style={styles.meta}>📂 {item.field}</Text>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.meta}>{item.questions.length} q</Text>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.date}>{item.date}</Text>
              </View>

              {/* small progress bar representing "quickness" */}
              <View style={styles.progressRow}>
                <View style={styles.progressBarBg}>
                  <Animated.View style={[styles.progressBarFill, { width: progressPercent }]} />
                </View>
                <Text style={styles.progressPct}>{item.questions.length * 10}%</Text>
              </View>
            </View>
          </View>

          <View style={styles.right}>
            <Animated.View style={[styles.levelBadge, { backgroundColor: levelColor(item.level), transform: [{ scale: pulse }] }]}>
              <Text style={styles.levelText}>{item.level}</Text>
            </Animated.View>

            <TouchableOpacity style={styles.previewBtn} onPress={() => setPreview(item)}>
              <Ionicons name="eye" size={16} color="#0b1220" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.takeBtn} onPress={() => handleTakeTest(item)}>
              <Text style={styles.takeText}>Take</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#071428" />
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Skill Tests</Text>
            <Text style={styles.headerSub}>Short MCQ tests to level up — quick & fun</Text>
          </View>

          <TouchableOpacity style={styles.headerIcon} onPress={() => { /* future actions */ }}>
            <Ionicons name="sparkles" size={20} color="#9fb0d9" />
          </TouchableOpacity>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color="#8ea7cf" />
            <TextInput
              placeholder="Search tests, topics, levels..."
              placeholderTextColor="#8ea7cf"
              value={query}
              onChangeText={setQuery}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {query ? (
              <TouchableOpacity onPress={() => setQuery('')} style={{ padding: 6 }}>
                <Ionicons name="close-circle" size={16} color="#8ea7cf" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <FlatList
          data={data}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 36, paddingTop: 6, alignItems: 'center' }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        />

        {/* preview modal */}
        <Modal visible={!!preview} transparent animationType="slide" onRequestClose={() => setPreview(null)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setPreview(null)}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{preview?.name}</Text>
                <Text style={styles.modalSub}>{preview?.level} • {preview?.questions?.length} questions</Text>
              </View>

              <View>
                {preview?.questions?.slice(0, 2).map((q, i) => (
                  <View key={q.id} style={styles.previewQ}>
                    <Text style={styles.previewQText}>{i + 1}. {q.text}</Text>
                    {q.options.slice(0, 3).map((opt, j) => (
                      <Text key={j} style={styles.previewOption}>• {opt}</Text>
                    ))}
                  </View>
                ))}
              </View>

              <View style={{ height: 12 }} />
              <TouchableOpacity style={styles.modalAction} onPress={() => {
                setPreview(null);
                handleTakeTest(preview);
              }}>
                <Text style={styles.modalActionText}>Start Test</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.modalClose} onPress={() => setPreview(null)}>
                <Text style={styles.modalCloseText}>Close</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

/* styles */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#071428' },
  container: { flex: 1, paddingTop: Platform.OS === 'android' ? 8 : 12 },

  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 10 },
  headerTitle: { color: '#eaf1ff', fontSize: 26, fontWeight: '900' },
  headerSub: { color: '#9fb0d9', marginTop: 6, fontSize: 12 },
  headerIcon: { backgroundColor: '#071b33', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#0e294a' },

  searchRow: { paddingHorizontal: 16, marginBottom: 10 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#071b33', paddingHorizontal: 12, borderRadius: 12, height: 44, borderWidth: 1, borderColor: '#0e294a' },
  searchInput: { marginLeft: 8, color: '#dbeaff', flex: 1, height: '100%' },

  cardWrap: {
    borderRadius: 14,
    overflow: 'visible',
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#08122a',
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#0f2a47',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },

  left: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 12 },
  iconCircle: { width: 56, height: 56, borderRadius: 12, backgroundColor: '#0f2746', alignItems: 'center', justifyContent: 'center' },

  title: { color: '#eaf1ff', fontSize: 16, fontWeight: '800' },
  meta: { color: '#9fb0d9', fontSize: 12 },
  dot: { color: '#3b557b', marginHorizontal: 6 },

  date: { color: '#7e93b6', fontSize: 12 },

  progressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  progressBarBg: { flex: 1, height: 8, backgroundColor: '#0b1220', borderRadius: 6, overflow: 'hidden', marginRight: 8 },
  progressBarFill: { height: '100%', backgroundColor: '#2b7bff' },
  progressPct: { color: '#9fb0d9', fontSize: 11, width: 44, textAlign: 'right' },

  right: { alignItems: 'flex-end', marginLeft: 10, width: 110 },
  levelBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, marginBottom: 10, minWidth: 86, alignItems: 'center' },
  levelText: { color: '#071422', fontWeight: '800', fontSize: 12 },

  previewBtn: { backgroundColor: '#eaf1ff', padding: 8, borderRadius: 10, marginBottom: 8 },
  takeBtn: { backgroundColor: '#6c5ce7', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12 },
  takeText: { color: '#fff', fontWeight: '900' },

  emptyText: { color: '#94a3b8', marginTop: 40, textAlign: 'center' },

  /* modal */
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(4,8,14,0.6)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#061226', borderRadius: 14, padding: 18, borderWidth: 1, borderColor: '#07203a' },
  modalHeader: { marginBottom: 12 },
  modalTitle: { color: '#eaf1ff', fontSize: 18, fontWeight: '900' },
  modalSub: { color: '#9fb0d9', marginTop: 6, fontSize: 12 },

  previewQ: { backgroundColor: '#071a33', padding: 12, borderRadius: 10, marginTop: 8 },
  previewQText: { color: '#dbeaff', fontWeight: '700' },
  previewOption: { color: '#cfe5ff', marginTop: 6, marginLeft: 6 },

  modalAction: { marginTop: 12, backgroundColor: '#2b7bff', paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  modalActionText: { color: '#fff', fontWeight: '900' },
  modalClose: { marginTop: 8, alignItems: 'center', paddingVertical: 8 },
  modalCloseText: { color: '#9fb0d9' },
});
