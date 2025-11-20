// screens/TestAnswersScreen.js
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  Animated,
  Share,
  Pressable,
  LayoutAnimation,
  UIManager,
  Platform,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const COLORS = {
  bg: '#071025',
  card: '#0f1724',
  accent: '#6c5ce7',
  correct: '#34d399',
  wrong: '#fb7185',
  text: '#e6eefc',
  muted: '#9fb0d9',
};

export default function TestAnswersScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { test, questions = [], answers = {}, result = {} } = route.params || {};

  // animated score
  const scoreAnim = useRef(new Animated.Value(0)).current;
  const [expandedQ, setExpandedQ] = useState(null);

  useEffect(() => {
    const target = typeof result?.percent === 'number' ? result.percent : 0;
    Animated.timing(scoreAnim, {
      toValue: target,
      duration: 900,
      useNativeDriver: false,
    }).start();
  }, [result?.percent, scoreAnim]);

  if (!test) return null;

  // climb to top-most navigator (safe navigation for nested stacks)
  const getTopNavigator = () => {
    let nav = navigation;
    while (nav && typeof nav.getParent === 'function') {
      const parent = nav.getParent();
      if (!parent) break;
      nav = parent;
    }
    return nav;
  };

  const safeNavigate = (name, params) => {
    try {
      const topNav = getTopNavigator();
      topNav.navigate(name, params);
    } catch (err) {
      // fallback to local navigation methods
      try {
        navigation.navigate(name, params);
      } catch (e) {
        console.warn(`Navigation to ${name} failed`, e);
      }
    }
  };

  const safeReplace = (name, params) => {
    try {
      const topNav = getTopNavigator();
      if (topNav && typeof topNav.replace === 'function') {
        topNav.replace(name, params);
        return;
      }
    } catch (e) {
      // ignore
    }
    try {
      navigation.replace(name, params);
    } catch (e) {
      console.warn(`Replace to ${name} failed`, e);
      // last resort: navigate
      try {
        navigation.navigate(name, params);
      } catch (_) {}
    }
  };

  const onDone = () => {
    // prefer a replace to clear stack; fallback to navigate
    safeReplace('MainTabs');
  };

  const onRetake = () => {
    // navigate to TestAttempt with same test
    safeNavigate('TestAttempt', { test });
  };

  const onReview = () => {
    // open TestReview if available
    safeNavigate('TestReview', { test, questions, answers });
  };

  const onShare = async () => {
    try {
      const msg = `I scored ${result?.percent ?? 0}% on "${test.name}" — ${result?.correct ?? 0}/${result?.total ?? 0} correct. Try it on SkillCircle!`;
      await Share.share({ message: msg });
    } catch (e) {
      console.warn('Share failed', e);
    }
  };

  const toggleExpand = (qid) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedQ((prev) => (prev === qid ? null : qid));
  };

  const renderOption = (opt, i, selectedIndex, correctIndex) => {
    const isSelected = selectedIndex === i;
    const isCorrect = correctIndex === i;

    const rowStyle = [
      styles.optRow,
      isCorrect && { borderColor: COLORS.correct, backgroundColor: '#042917' },
      !isCorrect && isSelected && { borderColor: '#283044', backgroundColor: '#1a1f2b' },
    ];

    const textStyle = [
      styles.optText,
      isCorrect && { color: COLORS.correct, fontWeight: '800' },
      !isCorrect && isSelected && { color: '#fff', fontWeight: '700' },
    ];

    return (
      <View key={i} style={rowStyle}>
        <Text style={textStyle}>
          {isSelected ? '●' : '◦'} {String.fromCharCode(65 + i)}. {opt}
        </Text>
        {isCorrect ? <Text style={styles.correctBadge}>✓</Text> : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onDone} accessibilityLabel="Done">
            <Text style={styles.back}>Done</Text>
          </Pressable>

          <Text style={styles.title} numberOfLines={1} ellipsizeMode="tail">{test.name}</Text>

          <View style={{ width: 48 }} />{/* placeholder */}
        </View>

        <View style={styles.summary}>
          {/* Animated numeric score using listener */}
          <AnimatedNumber value={scoreAnim} style={styles.score} />
          <Text style={styles.sub}>{/* space for subtle label */}</Text>
          <Text style={styles.subStatic}>{result?.correct ?? 0} / {result?.total ?? 0} correct</Text>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={onRetake} accessibilityLabel="Retake test">
            <Ionicons name="repeat" size={16} color="#fff" />
            <Text style={styles.actionText}>Retake</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={onReview} accessibilityLabel="Review answers">
            <Ionicons name="eye-outline" size={16} color="#fff" />
            <Text style={styles.actionText}>Review</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={onShare} accessibilityLabel="Share result">
            <Ionicons name="share-social-outline" size={16} color="#fff" />
            <Text style={styles.actionText}>Share</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={questions}
          keyExtractor={(q) => q.id}
          renderItem={({ item, index }) => {
            const selected = typeof answers?.[item.id] === 'number' ? answers[item.id] : null;
            const correct = item.correctIndex;
            const isCorrect = selected !== null && selected === correct;
            const expanded = expandedQ === item.id;

            return (
              <TouchableOpacity
                activeOpacity={0.95}
                onPress={() => toggleExpand(item.id)}
                style={[styles.qCard, expanded && { borderColor: COLORS.accent }]}
              >
                <View style={styles.qHeader}>
                  <Text style={styles.qTitle}>{index + 1}. {item.text}</Text>
                  <Text style={[styles.resultText, isCorrect ? styles.correctText : styles.wrongText]}>
                    {isCorrect ? 'Correct' : 'Wrong'}
                  </Text>
                </View>

                <View style={styles.optionsWrap}>
                  {item.options.map((opt, i) => renderOption(opt, i, selected, correct))}
                </View>

                {expanded ? (
                  <View style={styles.expanded}>
                    <Text style={styles.explTitle}>Explanation</Text>
                    <Text style={styles.explText}>
                      {item.explanation ? item.explanation : 'No explanation provided for this question.'}
                    </Text>
                    <View style={styles.metaRow}>
                      <Text style={styles.metaText}>Your answer: {selected !== null ? String.fromCharCode(65 + selected) : '—'}</Text>
                      <Text style={styles.metaText}>Correct: {String.fromCharCode(65 + correct)}</Text>
                    </View>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={{ paddingBottom: 100, paddingTop: 8 }}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </SafeAreaView>
  );
}

/* small helper component to show animated number properly */
function AnimatedNumber({ value, style }) {
  const [num, setNum] = useState(0);
  useEffect(() => {
    const id = value.addListener(({ value: v }) => {
      setNum(Math.round(v));
    });
    return () => {
      try {
        value.removeListener(id);
      } catch (e) {
        // some RN versions require removeAllListeners
        try { value.removeAllListeners(); } catch (_) {}
      }
    };
  }, [value]);
  return <Text style={style}>{num}%</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: 14 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  back: { color: COLORS.muted, fontWeight: '700' },
  title: { color: COLORS.text, fontSize: 18, fontWeight: '800', flex: 1, textAlign: 'center' },

  summary: { alignItems: 'center', marginVertical: 12, paddingVertical: 8 },
  score: { color: COLORS.accent, fontSize: 44, fontWeight: '900' },
  sub: { color: COLORS.muted, fontSize: 14, marginTop: -8 },
  subStatic: { color: COLORS.muted, fontSize: 13, marginTop: 6 },

  actionsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 },
  actionBtn: {
    backgroundColor: COLORS.accent,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionText: { color: '#fff', fontWeight: '700', marginLeft: 8 },

  qCard: {
    backgroundColor: COLORS.card,
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#0b1520',
  },
  qHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  qTitle: { color: COLORS.text, fontWeight: '800', flex: 1, marginRight: 10 },
  optionsWrap: { marginTop: 10 },
  optRow: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#0b1220',
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optText: { color: COLORS.muted },
  correctBadge: { color: COLORS.correct, fontWeight: '900', marginLeft: 8 },

  resultText: { fontWeight: '800' },
  correctText: { color: COLORS.correct },
  wrongText: { color: COLORS.wrong },

  expanded: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#0b1830' },
  explTitle: { color: COLORS.muted, fontWeight: '800', marginBottom: 6 },
  explText: { color: '#dfeeff', marginBottom: 8 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  metaText: { color: COLORS.muted, fontSize: 12 },
});
