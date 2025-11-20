
import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
  Platform,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';

const { width: SCREEN_W } = Dimensions.get('window');

const COLORS = {
  bg: '#07172A',
  card: '#0B1B31',
  primary: '#2B7BFF',
  accent: '#70A8FF',
  text: '#EAF1FF',
  muted: '#9fb0d9',
};

export default function HomeScreen() {
  const navigation = useNavigation();

  // animated values
  const scrollY = useRef(new Animated.Value(0)).current;
  const heroScale = useRef(new Animated.Value(0.98)).current;
  const listEntrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // entrance animation for cards
    Animated.timing(listEntrance, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    // tiny hero pop on mount
    Animated.sequence([
      Animated.timing(heroScale, { toValue: 1.02, duration: 260, useNativeDriver: true }),
      Animated.spring(heroScale, { toValue: 1, friction: 7, useNativeDriver: true }),
    ]).start();
  }, [listEntrance, heroScale]);

  // header opacity / translation as user scrolls
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 80],
    outputRange: [1, 0.0],
    extrapolate: 'clamp',
  });
  const headerTranslate = scrollY.interpolate({
    inputRange: [0, 80],
    outputRange: [0, -10],
    extrapolate: 'clamp',
  });

  // hero parallax
  const heroTranslate = scrollY.interpolate({
    inputRange: [0, 200],
    outputRange: [0, -36],
    extrapolate: 'clamp',
  });

  // recommended card scale on entrance
  const recScale = listEntrance.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });
  const recOpacity = listEntrance.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  const QUICK_ACTIONS = [
    { id: 'notes', label: 'Notes', icon: 'document-text-outline', to: 'Notes' },
    { id: 'tests', label: 'Tests', icon: 'clipboard-outline', to: 'Tests' },
    { id: 'community', label: 'Community', icon: 'people-outline', to: 'Community' },
  ];

  const RECOMMENDED = ['React', 'JavaScript', 'DevOps', 'UI/UX', 'Python', 'AI/ML'];

  const ActionCard = ({ item }) => {
    const scale = useRef(new Animated.Value(1)).current;
    const onPressIn = () => Animated.spring(scale, { toValue: 0.96, useNativeDriver: true }).start();
    const onPressOut = () => Animated.spring(scale, { toValue: 1, friction: 6, useNativeDriver: true }).start();
    return (
      <Animated.View style={{ transform: [{ scale }], alignItems: 'center', width: '31%' }}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate(item.to)}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          accessibilityLabel={`${item.label} quick action`}
          style={styles.actionCard}
        >
          <Ionicons name={item.icon} size={28} color={COLORS.accent} />
          <Text style={styles.actionText}>{item.label}</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      {/* sticky header */}
      <Animated.View
        style={[
          styles.header,
          { opacity: headerOpacity, transform: [{ translateY: headerTranslate }] },
        ]}
      >
        <Text style={styles.welcomeText} accessible accessibilityRole="header">
          Welcome Back 👋
        </Text>

        <TouchableOpacity
          style={styles.headerProfile}
          onPress={() => navigation.navigate('Profile')}
          accessibilityLabel="Open profile"
        >
          <Ionicons name="person-circle-outline" size={36} color={COLORS.accent} />
        </TouchableOpacity>
      </Animated.View>

      <Animated.ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
      >
        {/* Hero */}
        <Animated.View
          style={[
            styles.heroCard,
            {
              transform: [{ translateY: heroTranslate }, { scale: heroScale }],
              shadowOpacity: heroScale.interpolate({ inputRange: [0.98, 1.02], outputRange: [0.08, 0.16] }),
            },
          ]}
        >
          <View style={styles.heroRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>SkillCircle Hub</Text>
              <Text style={styles.heroSubtitle}>Learn • Share • Level up — daily streaks & rewards</Text>
            </View>

            <TouchableOpacity
              style={styles.heroAction}
              onPress={() => navigation.navigate('Courses')}
              accessibilityLabel="Explore courses"
            >
              <Ionicons name="rocket" size={20} color="#fff" />
              <Text style={styles.heroActionText}>Explore</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.heroStatRow}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Streak</Text>
              <Text style={styles.statValue}>7 🔥</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Badges</Text>
              <Text style={styles.statValue}>12 🏅</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Points</Text>
              <Text style={styles.statValue}>3,450 ✨</Text>
            </View>
          </View>
        </Animated.View>

        {/* Quick actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionRow}>
            {QUICK_ACTIONS.map((a) => (
              <ActionCard key={a.id} item={a} />
            ))}
          </View>
        </View>

        {/* Recommended horizontal */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recommended For You</Text>
          <Animated.View style={{ transform: [{ scale: recScale }], opacity: recOpacity }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recoScroll}
              snapToAlignment="start"
              decelerationRate="fast"
              snapToInterval={200}
            >
              {RECOMMENDED.map((topic, i) => (
                <TouchableOpacity
                  key={topic}
                  activeOpacity={0.95}
                  onPress={() => navigation.navigate('Courses', { topic })}
                  style={[styles.recommendCard, { marginLeft: i === 0 ? 16 : 8 }]}
                  accessibilityLabel={`Open recommended topic ${topic}`}
                >
                  <Text style={styles.recommendTitle}>{topic}</Text>
                  <Text style={styles.recommendSub}>Trending • {topic}</Text>
                  <View style={styles.recoFooter}>
                    <View style={styles.tag}><Text style={styles.tagText}>Popular</Text></View>
                    <Text style={styles.recoMore}>Explore →</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </View>

        {/* filler / other sections can be added here */}
        <View style={{ height: 80 }} />
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 10 : 18,
    paddingBottom: 8,
    backgroundColor: 'transparent',
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  welcomeText: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  headerProfile: { marginLeft: 10 },

  container: { paddingBottom: 48 },

  heroCard: {
    marginHorizontal: 16,
    marginTop: 6,
    borderRadius: 14,
    padding: 18,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: '#0E2E5A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 8,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  heroTitle: { color: COLORS.text, fontSize: 20, fontWeight: '900' },
  heroSubtitle: { color: COLORS.muted, marginTop: 6, maxWidth: SCREEN_W * 0.62 },
  heroAction: {
    marginLeft: 12,
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  heroActionText: { color: '#fff', marginTop: 4, fontWeight: '700', fontSize: 12 },

  heroStatRow: { flexDirection: 'row', marginTop: 14, justifyContent: 'space-between' },
  statCard: { flex: 1, backgroundColor: '#061a36', padding: 10, borderRadius: 10, marginRight: 8, alignItems: 'center' },
  statLabel: { color: COLORS.muted, fontSize: 12 },
  statValue: { color: COLORS.text, fontWeight: '900', marginTop: 6 },

  section: { marginTop: 20 },
  sectionTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800', marginLeft: 16, marginBottom: 12 },

  actionRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 },

  actionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: '#0E2E5A',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    width: '100%',
  },
  actionText: { color: COLORS.text, marginTop: 8, fontWeight: '700', fontSize: 13 },

  recommendCard: {
    width: 180,
    height: 120,
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#061628',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#0E2E5A',
    justifyContent: 'space-between',
  },
  recommendTitle: { color: COLORS.text, fontWeight: '900', fontSize: 16 },
  recommendSub: { color: COLORS.muted, marginTop: 6, fontSize: 12 },
  recoFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tag: { backgroundColor: '#0b2340', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  tagText: { color: COLORS.accent, fontWeight: '800', fontSize: 12 },
  recoMore: { color: COLORS.muted, fontSize: 12 },

  recoScroll: { paddingVertical: 6, paddingRight: 16 },
});
