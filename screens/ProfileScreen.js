// screens/ProfileScreen.js
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Modal,
  TextInput,
  ScrollView,
  Alert,
  SafeAreaView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from 'react-native-vector-icons/Ionicons';

const STORAGE_KEY = '@user_profile_v1';

export default function ProfileScreen({ route, navigation }) {
  const initialFromRoute = (route?.params?.user) || {
    name: 'Sujit Bhagwat',
    skillLevel: 'Intermediate',
    points: 245,
    coursesCompleted: 5,
    achievements: ['💻 Coding Master', '🎨 Creative Genius', '🧠 Quiz Champ'],
    favoriteTech: ['React Native', 'Java', 'Python'],
    hobbies: ['Gaming 🎮', 'Music 🎵', 'Photography 📸'],
    bio: 'Learning and building cool stuff daily! 🚀',
  };

  // local state for profile
  const [user, setUser] = useState(initialFromRoute);
  const [skillRating, setSkillRating] = useState(initialFromRoute.skillRating ?? 4);

  // edit modal state
  const [editOpen, setEditOpen] = useState(false);
  const scale = useRef(new Animated.Value(0.9)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  // editing form fields
  const [formName, setFormName] = useState('');
  const [formBio, setFormBio] = useState('');
  const [formTech, setFormTech] = useState(''); // comma-separated
  const [formHobbies, setFormHobbies] = useState('');
  const [formRating, setFormRating] = useState(4);

  // animate modal in/out
  const openEdit = () => {
    setFormName(user.name || '');
    setFormBio(user.bio || '');
    setFormTech((user.favoriteTech || []).join(', '));
    setFormHobbies((user.hobbies || []).join(', '));
    setFormRating(user.skillRating ?? 4);
    setEditOpen(true);
    scale.setValue(0.92);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 8 }),
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  };
  const closeEdit = () => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 0.96, duration: 180, useNativeDriver: true }),
    ]).start(() => setEditOpen(false));
  };

  // load saved profile if present (persisted local)
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          setUser((p) => ({ ...p, ...parsed }));
          setSkillRating(parsed.skillRating ?? parsed.skillLevel ?? skillRating);
        }
      } catch (e) {
        console.warn('Failed loading profile', e);
      }
    })();
  }, []);

  const saveProfile = async () => {
    // basic validation
    if (!formName.trim()) {
      Alert.alert('Validation', 'Name cannot be empty.');
      return;
    }

    const updated = {
      ...user,
      name: formName.trim(),
      bio: formBio.trim(),
      favoriteTech: formTech.split(',').map((t) => t.trim()).filter(Boolean),
      hobbies: formHobbies.split(',').map((h) => h.trim()).filter(Boolean),
      skillRating: Number(formRating) || 0,
    };

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setUser(updated);
      setSkillRating(updated.skillRating ?? skillRating);
      closeEdit();
      Alert.alert('Saved', 'Profile updated locally.');
    } catch (e) {
      console.warn('save profile err', e);
      Alert.alert('Error', 'Failed to save profile.');
    }
  };

  // animated progress bar for points
  const maxPoints = 500;
  const progressAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progressAnim, { toValue: Math.min(user.points || 0, maxPoints), duration: 900, useNativeDriver: false }).start();
  }, [user.points]);

  const renderStars = () =>
    Array.from({ length: 5 }, (_, i) => (
      <Text key={i} style={i < skillRating ? styles.starActive : styles.starInactive}>
        {i < skillRating ? '⭐' : '☆'}
      </Text>
    ));

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View style={styles.topRow}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Text style={styles.avatarLetter}>{(user.name || 'U')[0]}</Text>
            </View>
            <TouchableOpacity style={styles.editAvatar} onPress={() => Alert.alert('Change avatar', 'Image upload not implemented in demo.')}>
              <Ionicons name="camera-outline" size={18} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.skillLevel}>{user.skillLevel}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              {renderStars()}
              <TouchableOpacity style={styles.smallEditBtn} onPress={openEdit}>
                <Ionicons name="pencil" size={14} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Basic Info Card */}
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Points</Text>
            <Text style={styles.infoValue}>{user.points}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Courses</Text>
            <Text style={styles.infoValue}>{user.coursesCompleted}</Text>
          </View>
          <View style={{ marginTop: 12 }}>
            <Text style={styles.sectionTitle}>Progress to next level</Text>
            <View style={styles.progressBg}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, maxPoints],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            </View>
            <Text style={styles.progressText}>{user.points} / {maxPoints} points</Text>
          </View>
        </View>

        {/* Bio */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.paragraph}>{user.bio}</Text>
        </View>

        {/* Favorite Tech & Hobbies */}
        <View style={styles.rowCards}>
          <View style={[styles.smallCard, { flex: 1, marginRight: 8 }]}>
            <Text style={styles.sectionTitle}>Favorite Tech</Text>
            <Text style={styles.paragraph}>{(user.favoriteTech || []).join(', ') || '—'}</Text>
          </View>
          <View style={[styles.smallCard, { flex: 1 }]}>
            <Text style={styles.sectionTitle}>Hobbies</Text>
            <Text style={styles.paragraph}>{(user.hobbies || []).join(', ') || '—'}</Text>
          </View>
        </View>

        {/* Achievements */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Achievements</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
            {(user.achievements || []).map((b, i) => (
              <View key={i} style={styles.badge}>
                <Text style={styles.badgeText}>{b}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Edit Profile CTA */}
        <TouchableOpacity style={styles.cta} onPress={openEdit}>
          <Ionicons name="create-outline" size={18} color="#fff" />
          <Text style={styles.ctaText}>Edit profile</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Edit modal */}
      <Modal visible={editOpen} transparent animationType="none" onRequestClose={closeEdit}>
        <View style={styles.modalBackdrop}>
          <Animated.View style={[styles.modalCard, { transform: [{ scale }], opacity }]}>
            <ScrollView contentContainerStyle={{ padding: 16 }}>
              <Text style={styles.modalTitle}>Edit profile</Text>

              <Text style={styles.inputLabel}>Full name</Text>
              <TextInput style={styles.input} value={formName} onChangeText={setFormName} placeholder="Full name" placeholderTextColor="#999" />

              <Text style={styles.inputLabel}>Short bio</Text>
              <TextInput style={[styles.input, { height: 80 }]} value={formBio} onChangeText={setFormBio} placeholder="Say something about yourself" placeholderTextColor="#999" multiline />

              <Text style={styles.inputLabel}>Favorite tech (comma separated)</Text>
              <TextInput style={styles.input} value={formTech} onChangeText={setFormTech} placeholder="React Native, Java, Python" placeholderTextColor="#999" />

              <Text style={styles.inputLabel}>Hobbies (comma separated)</Text>
              <TextInput style={styles.input} value={formHobbies} onChangeText={setFormHobbies} placeholder="Gaming, Music, Photography" placeholderTextColor="#999" />

              <Text style={styles.inputLabel}>Self rating (1-5)</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                {[1,2,3,4,5].map((n) => (
                  <TouchableOpacity key={n} onPress={() => setFormRating(n)} style={{ marginRight: 8 }}>
                    <Text style={n <= formRating ? styles.starActive : styles.starInactive}>{n <= formRating ? '⭐' : '☆'}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={closeEdit}>
                  <Text style={styles.modalBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, styles.saveBtn]} onPress={() => { setFormRating(Number(formRating)); saveProfile(); }}>
                  <Text style={[styles.modalBtnText, { color: '#fff' }]}>Save</Text>
                </TouchableOpacity>
              </View>

            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* styles */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1530' },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  avatarWrap: { position: 'relative' },
  avatar: {
    width: 86, height: 86, borderRadius: 16, backgroundColor: '#151b36', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#0f2746',
  },
  avatarLetter: { color: '#6c5ce7', fontSize: 28, fontWeight: '900' },
  editAvatar: { position: 'absolute', right: -6, bottom: -6, backgroundColor: '#2b6bff', padding: 8, borderRadius: 16, borderWidth: 1, borderColor: '#061226' },

  name: { color: '#eaf1ff', fontSize: 20, fontWeight: '900' },
  skillLevel: { color: '#94a3b8', marginTop: 6 },

  smallEditBtn: { marginLeft: 10, backgroundColor: '#071428', padding: 6, borderRadius: 8, borderWidth: 1, borderColor: '#0e2b4f' },

  card: { backgroundColor: '#061226', borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#07203a' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  infoLabel: { color: '#9fb0d9' },
  infoValue: { color: '#eaf1ff', fontWeight: '800' },

  sectionTitle: { color: '#9fb0d9', fontWeight: '800', marginBottom: 6 },
  paragraph: { color: '#dfeeff' },

  rowCards: { flexDirection: 'row', marginBottom: 12 },
  smallCard: { backgroundColor: '#061226', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#07203a' },

  badge: { backgroundColor: '#081a2a', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, marginRight: 8, marginBottom: 8, borderWidth: 1, borderColor: '#07203a' },
  badgeText: { color: '#fff', fontWeight: '700' },

  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8, marginBottom: Platform.OS === 'android' ? 36 : 24 },
  ctaText: { color: '#fff', fontWeight: '800', marginLeft: 8 },

  /* progress */
  progressBg: { height: 12, backgroundColor: '#0b1a2b', borderRadius: 8, overflow: 'hidden' },
  progressFill: { height: 12, backgroundColor: '#6c5ce7', borderRadius: 8 },
  progressText: { color: '#9fb0d9', marginTop: 6, fontSize: 12 },

  /* modal */
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(2,6,12,0.6)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: '#061226', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#07203a' },
  modalTitle: { color: '#eaf1ff', fontSize: 18, fontWeight: '800', marginBottom: 12 },
  inputLabel: { color: '#9fb0d9', fontWeight: '700', marginBottom: 6 },
  input: { backgroundColor: '#0b1726', color: '#eaf1ff', borderRadius: 10, padding: 10, marginBottom: 10 },

  modalBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#071428', marginRight: 8, borderWidth: 1, borderColor: '#0b1220' },
  saveBtn: { backgroundColor: '#2b6bff', marginLeft: 8 },

  modalBtnText: { color: '#9fb0d9', fontWeight: '800' },

  /* small stars */
  starActive: { color: '#ffd166', fontSize: 20, marginRight: 6 },
  starInactive: { color: '#7f8aa3', fontSize: 20, marginRight: 6 },
});
