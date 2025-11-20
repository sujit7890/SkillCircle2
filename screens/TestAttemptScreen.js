// screens/TestAttemptScreen.js
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  FlatList,
  Alert,
  Animated,
  BackHandler,
  Modal,
  Pressable,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';

const STORAGE_KEY_PREFIX = '@test_attempt_';

export default function TestAttemptScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { test } = route.params || {};
  const questions = test?.questions ?? [];

  // state
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({}); // { qId: selectedIndex }
  const [submitted, setSubmitted] = useState(false);
  const [loadingSave, setLoadingSave] = useState(false);
  const [jumpVisible, setJumpVisible] = useState(false);
  const [timeLeft, setTimeLeft] = useState(() => (test?.durationSeconds ? test.durationSeconds : null)); // optional seconds
  const [paused, setPaused] = useState(false);

  // animations
  const selectAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  // refs
  const isMounted = useRef(true);

  const total = questions.length;
  const answeredCount = Object.keys(answers).length;

  // -----------------------
  // Helpers
  // -----------------------
  // climb to top-most navigator (safe navigation in nested stacks)
  const getTopNavigator = () => {
    let nav = navigation;
    while (nav && typeof nav.getParent === 'function') {
      const parent = nav.getParent();
      if (!parent) break;
      nav = parent;
    }
    return nav;
  };

  // -----------------------
  // Effects
  // -----------------------
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // animate progress when current changes
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: (current + 1) / Math.max(total, 1),
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [current, total, progressAnim]);

  // load saved attempt if exists
  useEffect(() => {
    (async () => {
      if (!test?.id) return;
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY_PREFIX + test.id);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.answers) setAnswers(parsed.answers);
          if (typeof parsed.current === 'number') setCurrent(Math.min(parsed.current, Math.max(0, total - 1)));
          if (typeof parsed.timeLeft === 'number') setTimeLeft(parsed.timeLeft);
        }
      } catch (e) {
        console.warn('Failed to load saved attempt', e);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [test?.id]);

  // persist progress debounced
  useEffect(() => {
    const id = setTimeout(() => persistProgress(), 700);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, current, timeLeft]);

  // back button handler (Android) — confirm before leaving
  useEffect(() => {
    const onBack = () => {
      confirmExit();
      return true; // prevent default
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => backHandler.remove();
  }, [answers, current]);

  // timer countdown if timeLeft provided
  useEffect(() => {
    if (timeLeft == null) return undefined;
    if (paused) return undefined;

    if (timeLeft <= 0) {
      // auto-submit when time expires
      handleAutoSubmit();
      return undefined;
    }
    const t = setInterval(() => {
      if (!isMounted.current) return;
      setTimeLeft((v) => (v != null ? v - 1 : v));
    }, 1000);
    return () => clearInterval(t);
  }, [timeLeft, paused]);

  // -----------------------
  // Actions
  // -----------------------
  const selectOption = (qId, idx) => {
    // small tap feedback
    Animated.sequence([
      Animated.timing(selectAnim, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.timing(selectAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start();

    setAnswers((p) => ({ ...p, [qId]: idx }));
  };

  const next = () => {
    if (current < total - 1) setCurrent((c) => c + 1);
  };

  const prev = () => {
    if (current > 0) setCurrent((c) => c - 1);
  };

  const computeScore = () => {
    let correct = 0;
    questions.forEach((q) => {
      const sel = answers[q.id];
      if (typeof sel === 'number' && sel === q.correctIndex) correct++;
    });
    const percent = total ? Math.round((correct / total) * 100) : 0;
    return { correct, total, percent };
  };

  const persistResult = async (result) => {
    try {
      const prevJson = await AsyncStorage.getItem('@testResults');
      const prev = prevJson ? JSON.parse(prevJson) : [];
      const entry = {
        id: `${test.id}-${Date.now()}`,
        testId: test.id,
        testName: test.name,
        date: new Date().toISOString(),
        ...result,
        answers,
      };
      await AsyncStorage.setItem('@testResults', JSON.stringify([entry, ...prev]));
      // clear saved attempt
      await AsyncStorage.removeItem(STORAGE_KEY_PREFIX + test.id);
    } catch (e) {
      console.warn('save result error', e);
    }
  };

  const persistProgress = async () => {
    if (!test?.id) return;
    try {
      if (isMounted.current) setLoadingSave(true);
      await AsyncStorage.setItem(STORAGE_KEY_PREFIX + test.id, JSON.stringify({ answers, current, timeLeft }));
    } catch (e) {
      console.warn('save progress error', e);
    } finally {
      if (isMounted.current) setLoadingSave(false);
    }
  };

  const handleSubmitConfirmed = async () => {
    if (submitted) return;
    setSubmitted(true);
    const result = computeScore();
    await persistResult(result);

    // safe navigation: climb to top navigator and navigate
    try {
      const topNav = getTopNavigator();
      // try navigate to TestAnswers; if not available, fallback to replace
      try {
        topNav.navigate('TestAnswers', { test, questions, answers, result });
      } catch (errNav) {
        // final fallback: replace in current nav
        navigation.replace('TestAnswers', { test, questions, answers, result });
      }
    } catch (err) {
      console.warn('Navigation to TestAnswers failed', err);
    }
  };

  const onSubmit = async () => {
    if (submitted) return;
    const unanswered = questions.filter((q) => answers[q.id] === undefined).length;
    if (unanswered > 0) {
      Alert.alert(
        'Unanswered questions',
        `You have ${unanswered} unanswered question(s). Submit anyway?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Submit', onPress: handleSubmitConfirmed },
        ]
      );
      return;
    }
    Alert.alert('Submit test', 'Are you sure you want to submit?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Submit', onPress: handleSubmitConfirmed },
    ]);
  };

  const handleAutoSubmit = async () => {
    if (submitted) return;
    // don't block UI thread; show immediate alert then submit
    Alert.alert('Time up', 'Time has expired — submitting your answers.', [{ text: 'OK' }]);
    await handleSubmitConfirmed();
  };

  const confirmExit = () => {
    Alert.alert(
      'Leave test?',
      'If you leave the test now you can resume later. Do you want to exit?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Exit',
          style: 'destructive',
          onPress: async () => {
            // ensure progress persisted before leaving
            await persistProgress();
            try {
              navigation.goBack();
            } catch (err) {
              // fallback: try top navigator
              const topNav = getTopNavigator();
              try { topNav.goBack(); } catch (e) { /* ignore */ }
            }
          },
        },
      ]
    );
  };

  // -----------------------
  // Render
  // -----------------------
  if (!test) return null;

  const q = questions[current];

  const formatTime = (s) => {
    if (s == null) return '';
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={confirmExit} style={styles.headerLeft}>
            <Ionicons name="chevron-back" size={20} color="#fff" />
            <Text style={styles.back}>Exit</Text>
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.title} numberOfLines={1}>{test.name}</Text>
            <View style={styles.progressRow}>
              <View style={styles.progressBar}>
                <Animated.View style={[styles.progressFill, { width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
              </View>
              <Text style={styles.progressText}>{current + 1}/{total}</Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            {timeLeft != null ? (
              <TouchableOpacity onPress={() => setPaused((p) => !p)} style={styles.timerBtn}>
                <Ionicons name={paused ? 'play' : 'pause'} size={16} color="#fff" />
                <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity onPress={() => setJumpVisible(true)} style={styles.iconBtn}>
              <Ionicons name="list" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Question card */}
        <View style={styles.card}>
          <Text style={styles.qIndex}>Question {current + 1} / {total}</Text>
          <Text style={styles.qText}>{q.text}</Text>

          <FlatList
            data={q.options}
            keyExtractor={(_, i) => `${q.id}-opt-${i}`}
            renderItem={({ item, index }) => {
              const selected = answers[q.id] === index;
              return (
                <Animated.View style={{ transform: [{ scale: selected ? 0.995 : 1 }] }}>
                  <TouchableOpacity
                    onPress={() => selectOption(q.id, index)}
                    activeOpacity={0.9}
                    style={[styles.option, selected && styles.optionSelected]}
                  >
                    <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                      {String.fromCharCode(65 + index)}. {item}
                    </Text>
                    {selected && <Ionicons name="checkmark-circle" size={20} color="#6c5ce7" />}
                  </TouchableOpacity>
                </Animated.View>
              );
            }}
            style={{ marginTop: 12 }}
          />

          {/* nav & submit */}
          <View style={styles.navRow}>
            <TouchableOpacity onPress={prev} disabled={current === 0} style={[styles.navBtn, current === 0 && styles.navDisabled]}>
              <Text style={styles.navText}>Previous</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={next} disabled={current === total - 1} style={[styles.navBtn, current === total - 1 && styles.navDisabled]}>
              <Text style={styles.navText}>Next</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.submitBtn} onPress={onSubmit}>
            <Text style={styles.submitText}>Submit Test</Text>
          </TouchableOpacity>

          <View style={styles.metaRow}>
            <Text style={styles.metaText}>Answered: {answeredCount}/{total}</Text>
            <Text style={styles.metaTextSmall}>{loadingSave ? 'Saving...' : 'Progress saved'}</Text>
          </View>
        </View>

        {/* Jump modal */}
        <Modal visible={jumpVisible} animationType="slide" transparent onRequestClose={() => setJumpVisible(false)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setJumpVisible(false)}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Jump to question</Text>
              <FlatList
                data={questions}
                keyExtractor={(_, i) => String(i)}
                numColumns={5}
                renderItem={({ item, index }) => {
                  const done = typeof answers[item.id] === 'number';
                  return (
                    <TouchableOpacity
                      style={[styles.jumpBtn, done && styles.jumpBtnDone]}
                      onPress={() => {
                        setJumpVisible(false);
                        setCurrent(index);
                      }}
                    >
                      <Text style={[styles.jumpText, done && styles.jumpTextDone]}>{index + 1}</Text>
                    </TouchableOpacity>
                  );
                }}
              />
              <TouchableOpacity style={styles.closeModal} onPress={() => setJumpVisible(false)}>
                <Text style={styles.closeModalText}>Close</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

/* styles (unchanged visually from your version, small cleanup) */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#071428' },
  container: { flex: 1, padding: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  back: { color: '#fff', marginLeft: 6 },
  headerCenter: { flex: 1, paddingHorizontal: 8 },
  title: { color: '#eaf1ff', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  progressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  progressBar: { flex: 1, height: 8, backgroundColor: '#0b1b2b', borderRadius: 8, overflow: 'hidden' },
  progressFill: { height: 8, backgroundColor: '#2b7bff' },
  progressText: { color: '#9fb0d9', marginLeft: 8, fontSize: 12 },

  headerRight: { flexDirection: 'row', alignItems: 'center' },
  timerBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0b1b33', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, marginRight: 8 },
  timerText: { color: '#fff', marginLeft: 6 },
  iconBtn: { padding: 6 },

  card: { backgroundColor: '#061726', borderRadius: 14, padding: 14, flex: 1 },
  qIndex: { color: '#9fb0d9', fontSize: 12 },
  qText: { color: '#eaf1ff', fontSize: 18, marginTop: 8, fontWeight: '700' },
  option: { padding: 12, borderRadius: 10, backgroundColor: '#071b33', marginTop: 10, borderWidth: 1, borderColor: '#08223b', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  optionSelected: { backgroundColor: '#0b2a54', borderColor: '#6c5ce7' },
  optionText: { color: '#cfe5ff' },
  optionTextSelected: { color: '#fff', fontWeight: '800' },

  navRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  navBtn: { padding: 10, borderRadius: 8, backgroundColor: '#071428' },
  navDisabled: { opacity: 0.4 },
  navText: { color: '#fff' },

  submitBtn: { marginTop: 14, backgroundColor: '#6c5ce7', padding: 14, borderRadius: 12, alignItems: 'center' },
  submitText: { color: '#fff', fontWeight: '800' },

  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  metaText: { color: '#9fb0d9', fontSize: 12 },
  metaTextSmall: { color: '#7f93b6', fontSize: 11 },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', paddingHorizontal: 18 },
  modalCard: { backgroundColor: '#061726', borderRadius: 12, padding: 14 },
  modalTitle: { color: '#eaf1ff', fontWeight: '800', marginBottom: 12 },
  jumpBtn: { width: 48, height: 48, borderRadius: 10, backgroundColor: '#071b33', margin: 6, alignItems: 'center', justifyContent: 'center' },
  jumpBtnDone: { backgroundColor: '#0b2a54', borderColor: '#6c5ce7' },
  jumpText: { color: '#bfe0ff', fontWeight: '800' },
  jumpTextDone: { color: '#fff' },
  closeModal: { marginTop: 12, alignSelf: 'center' },
  closeModalText: { color: '#9fb0d9', fontWeight: '700' },
});
