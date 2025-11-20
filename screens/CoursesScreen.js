// screens/CoursesScreen.js
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  SafeAreaView,
  Platform,
  ActivityIndicator,
  Animated,
  Dimensions,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Video from 'react-native-video'; // mp4/hls player
import YoutubePlayer from 'react-native-youtube-iframe'; // youtube iframe player

const { width: SCREEN_W } = Dimensions.get('window');

const COURSES = [
  {
    id: '1',
    title: 'React Native Basics',
    level: 'Beginner',
    progress: 70,
    duration: '2h 30m',
    color: '#6C5CE7',
    // sample mp4
    video: 'https://youtu.be/0-S5a0eXPoc?si=nkvFfBNGdBYb1uAr',
  },
  {
    id: '2',
    title: 'JS Advanced Patterns',
    level: 'Intermediate',
    progress: 40,
    duration: '3h 10m',
    color: '#00B894',
    // sample youtube
    video: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
  },
  {
    id: '3',
    title: 'Python for Data Science',
    level: 'Intermediate',
    progress: 55,
    duration: '4h 12m',
    color: '#FF7A66',
    video: 'https://www.w3schools.com/html/movie.mp4',
  },
  {
    id: '4',
    title: 'DevOps Fundamentals',
    level: 'Beginner',
    progress: 20,
    duration: '1h 40m',
    color: '#2B7BFF',
    video: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
  },
];

/* helpers */
const isYouTube = (url = '') => {
  if (typeof url !== 'string') return false;
  return /youtube\.com|youtu\.be/.test(url);
};

const extractYouTubeId = (url = '') => {
  // Basic extractor that handles typical youtube.com/watch?v= and youtu.be/
  const regex =
    /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,});?/;
  const m = url.match(regex);
  return m && m[1] ? m[1] : null;
};

export default function CoursesScreen() {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null); // selected course
  const [videoPaused, setVideoPaused] = useState(false);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  // animation values
  const listAnim = useRef(new Animated.Value(0)).current; // for staggering entry
  const modalScale = useRef(new Animated.Value(0.8)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // animate list entrance on mount
    Animated.timing(listAnim, {
      toValue: 1,
      duration: 550,
      useNativeDriver: true,
    }).start();
  }, [listAnim]);

  useEffect(() => {
    if (modalVisible) {
      modalScale.setValue(0.88);
      modalOpacity.setValue(0);
      Animated.parallel([
        Animated.spring(modalScale, { toValue: 1, useNativeDriver: true, friction: 8 }),
        Animated.timing(modalOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(modalOpacity, { toValue: 0, duration: 180, useNativeDriver: true }),
        Animated.timing(modalScale, { toValue: 0.96, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [modalVisible, modalOpacity, modalScale]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COURSES;
    return COURSES.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.level.toLowerCase().includes(q)
    );
  }, [query]);

  const openCourse = (course) => {
    setSelected(course);
    setVideoPaused(false);
    setModalVisible(true);
  };
  const closeCourse = () => {
    setModalVisible(false);
    setVideoPaused(true);
    setLoadingVideo(false);
    // small delay then clear selected so player unmounts smoothly
    setTimeout(() => setSelected(null), 250);
  };

  const renderCourse = ({ item, index }) => {
    // stagger each item slightly based on index using listAnim
    const translateY = listAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [18 + index * 4, 0],
    });
    const opacity = listAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
    });

    return (
      <Animated.View style={{ transform: [{ translateY }], opacity }}>
        <TouchableOpacity
          activeOpacity={0.95}
          style={styles.card}
          onPress={() => openCourse(item)}
        >
          <View style={[styles.thumb, { backgroundColor: item.color + '33' }]}>
            <View style={[styles.thumbInner, { backgroundColor: item.color }]} />
          </View>

          <View style={styles.content}>
            <Text style={styles.title}>{item.title}</Text>
            <View style={styles.metaRow}>
              <View style={styles.levelBadge}>
                <Text style={styles.levelText}>{item.level}</Text>
              </View>
              <Text style={styles.duration}>{item.duration}</Text>
            </View>

            <View style={styles.progressWrap}>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${item.progress}%`, backgroundColor: item.color }]} />
              </View>
              <Text style={styles.progressText}>{item.progress}%</Text>
            </View>
          </View>

          <View style={styles.chev}>
            <Ionicons name="chevron-forward" size={22} color="#bccbe6" />
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>Courses</Text>
      <Text style={styles.sub}>Learn new skills — track your progress</Text>

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#9fb0d9" />
          <TextInput
            placeholder="Search courses or levels..."
            placeholderTextColor="#9fb0d9"
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
            returnKeyType="search"
          />
        </View>

        <TouchableOpacity style={styles.filterBtn}>
          <Ionicons name="funnel-outline" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        renderItem={renderCourse}
        contentContainerStyle={{ paddingVertical: 12, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      />

      {/* Course Detail / Video Modal */}
      <Modal visible={modalVisible} animationType="none" onRequestClose={closeCourse} transparent>
        <View style={styles.modalBackdrop}>
          <Animated.View style={[styles.modalCard, { transform: [{ scale: modalScale }], opacity: modalOpacity }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={closeCourse} style={styles.modalBack}>
                <Ionicons name="chevron-back" size={22} color="#e6f0ff" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>{selected?.title}</Text>
            </View>

            {/* Video area */}
            <View style={styles.videoWrap}>
              {/* youtube */}
              {selected && isYouTube(selected.video) ? (
                <>
                  {extractYouTubeId(selected.video) ? (
                    <YoutubePlayer
                      height={Math.min(260, SCREEN_W * 0.56)}
                      play={!videoPaused}
                      videoId={extractYouTubeId(selected.video)}
                      onChangeState={(s) => {
                        // states: playing, paused, ended...
                        if (s === 'buffering') setLoadingVideo(true);
                        else setLoadingVideo(false);
                      }}
                    />
                  ) : (
                    <Text style={{ color: '#fff' }}>Invalid YouTube URL</Text>
                  )}
                </>
              ) : (
                // mp4 / direct
                selected ? (
                  <>
                    {loadingVideo && (
                      <View style={styles.videoLoader}>
                        <ActivityIndicator size="large" color={selected.color} />
                        <Text style={{ color: '#fff', marginTop: 8 }}>Loading video...</Text>
                      </View>
                    )}
                    <Video
                      source={{ uri: selected.video }}
                      style={styles.video}
                      controls
                      paused={videoPaused}
                      resizeMode="contain"
                      onBuffer={() => setLoadingVideo(true)}
                      onLoad={() => setLoadingVideo(false)}
                      onError={(e) => {
                        setLoadingVideo(false);
                        console.warn('Video error', e);
                      }}
                    />
                  </>
                ) : null
              )}
            </View>

            {/* details */}
            <View style={styles.modalBody}>
              <Text style={styles.modalSubtitle}>Course details</Text>
              <Text style={styles.modalText}>
                Level: <Text style={{ fontWeight: '800' }}>{selected?.level}</Text>
              </Text>
              <Text style={styles.modalText}>
                Progress: <Text style={{ fontWeight: '800' }}>{selected?.progress}%</Text>
              </Text>

              <View style={{ height: 14 }} />

              <TouchableOpacity
                style={[styles.enrollBtn, { backgroundColor: selected?.color || '#6C5CE7' }]}
                onPress={() => alert('Start/resume course (mock)')}
              >
                <Text style={styles.enrollText}>Start / Resume</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* styles (same look as before with small layout tweaks) */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#071428', padding: 16 },
  header: { color: '#EAF1FF', fontSize: 28, fontWeight: '800' },
  sub: { color: '#9fb0d9', marginTop: 6, marginBottom: 12 },

  searchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#071b33',
    paddingHorizontal: 12,
    borderRadius: 12,
    height: 46,
  },
  searchInput: {
    marginLeft: 8,
    color: '#eaf1ff',
    flex: 1,
    height: '100%',
  },
  filterBtn: {
    marginLeft: 10,
    backgroundColor: '#0e294a',
    padding: 12,
    borderRadius: 12,
  },

  card: {
    flexDirection: 'row',
    backgroundColor: '#0b1b2f',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#0f2a47',
  },
  thumb: {
    width: 68,
    height: 68,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  thumbInner: {
    width: 46,
    height: 46,
    borderRadius: 10,
    opacity: 0.98,
  },
  content: { flex: 1 },
  title: { color: '#EAF1FF', fontSize: 16, fontWeight: '800', marginBottom: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  levelBadge: {
    backgroundColor: '#071b33',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  levelText: { color: '#70A8FF', fontWeight: '700' },
  duration: { color: '#9fb0d9', fontSize: 12 },

  progressWrap: { marginTop: 10, flexDirection: 'row', alignItems: 'center' },
  progressBar: {
    flex: 1,
    height: 10,
    backgroundColor: '#071a2b',
    borderRadius: 6,
    overflow: 'hidden',
    marginRight: 8,
  },
  progressFill: { height: '100%', borderRadius: 6 },
  progressText: { color: '#9fb0d9', width: 52, textAlign: 'right' },

  chev: { marginLeft: 8 },

  /* modal */
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(2,6,12,0.6)', justifyContent: 'center', padding: 18 },
  modalCard: {
    backgroundColor: '#061226',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#07223d',
  },
  modalHeader: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#07203a',
  },
  modalBack: {
    padding: 8,
    marginRight: 8,
  },
  modalTitle: { color: '#eaf1ff', fontSize: 18, fontWeight: '800' },

  videoWrap: {
    height: Math.min(260, SCREEN_W * 0.56),
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  video: { width: '100%', height: '100%' },
  videoLoader: { position: 'absolute', zIndex: 4, alignItems: 'center' },

  modalBody: {
    padding: 16,
  },
  modalSubtitle: { color: '#9fb0d9', marginBottom: 8, fontWeight: '700' },
  modalText: { color: '#e6f0ff', marginBottom: 6 },
  enrollBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  enrollText: { color: '#fff', fontWeight: '800' },
});
