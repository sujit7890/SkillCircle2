// screens/CommunityScreen.js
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
  StatusBar,
  Platform,
  Share,
  Animated,
  LayoutAnimation,
  UIManager,
  Pressable,
  Keyboard,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/* ---------- sample data ---------- */
const initialPosts = [
  {
    id: '1',
    author: 'Sujit',
    content: 'Just completed React Native Basics! 🎉 Any tips for animation libraries?',
    likes: 10,
    comments: [
      { id: 'c1', author: 'Anita', text: 'Congrats! Check out Reanimated + Moti.' },
      { id: 'c2', author: 'Ravi', text: 'React Native Reanimated is super powerful.' },
    ],
    time: '2h',
    group: 'Frontend',
    pinned: true,
  },
  {
    id: '2',
    author: 'Anita',
    content: 'Anyone wants to collaborate on a JS project? I have an idea for a learning app.',
    likes: 5,
    comments: [{ id: 'c3', author: 'Sujit', text: "I'm interested — let's chat!" }],
    time: '1d',
    group: 'Open Source',
  },
  {
    id: '3',
    author: 'Kumar',
    content: 'What are the best resources to learn DSA for interviews?',
    likes: 8,
    comments: [],
    time: '3d',
    group: 'DSA',
  },
];

const HOT_TOPICS = ['React', 'JavaScript', 'UI/UX', 'Mobile', 'DevOps', 'Python', 'AI/ML'];

const INDUSTRY_GROUPS = [
  { id: 'g1', name: 'Frontend', desc: 'React, Vue, Angular' },
  { id: 'g2', name: 'Backend', desc: 'Node, Java, Go' },
  { id: 'g3', name: 'Mobile', desc: 'React Native, Flutter' },
  { id: 'g4', name: 'Data', desc: 'AI, ML, Data Eng.' },
  { id: 'g5', name: 'DevOps', desc: 'CI/CD, Cloud' },
];

/* Enable LayoutAnimation on Android */
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/* ---------- helper styles/colors ---------- */
const COLORS = {
  bg: '#071428',
  card: '#081726',
  soft: '#0b2133',
  accent: '#6c5ce7',
  accentLight: '#9a8cff',
  text: '#EAF1FF',
  muted: '#9fb0d9',
  positive: '#34d399',
  danger: '#fb7185',
};

/* ---------- main component ---------- */
export default function CommunityScreen() {
  const insets = useSafeAreaInsets ? useSafeAreaInsets() : { top: 0, bottom: 0 };

  const [posts, setPosts] = useState(initialPosts);
  const [newPost, setNewPost] = useState('');
  const [query, setQuery] = useState('');
  const [activeTopic, setActiveTopic] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [modalPost, setModalPost] = useState(null); // post for detail modal
  const [liked, setLiked] = useState(() =>
    Object.fromEntries(initialPosts.map((p) => [p.id, false]))
  );
  const [saved, setSaved] = useState(() =>
    Object.fromEntries(initialPosts.map((p) => [p.id, false]))
  );

  // animations
  const listAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(listAnim, { toValue: 1, duration: 540, useNativeDriver: true }).start();
  }, [listAnim]);

  // optimistic UI micro animation values per-post
  const likeScale = useRef({}).current;
  const saveScale = useRef({}).current;
  const ensureAnim = (map, id) => {
    if (!map[id]) map[id] = new Animated.Value(1);
    return map[id];
  };

  // Post add animation
  useEffect(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  }, [posts.length]);

  const addPost = () => {
    if (newPost.trim() === '') return;
    const obj = {
      id: (Date.now()).toString(),
      author: 'You',
      content: newPost.trim(),
      likes: 0,
      comments: [],
      time: 'now',
      group: selectedGroup ? selectedGroup.name : 'General',
    };
    setPosts((p) => [obj, ...p]);
    setNewPost('');
    Keyboard.dismiss();
  };

  const toggleLike = (postId) => {
    // animate pop
    const s = ensureAnim(likeScale, postId);
    Animated.sequence([
      Animated.timing(s, { toValue: 1.18, duration: 140, useNativeDriver: true }),
      Animated.timing(s, { toValue: 1, duration: 140, useNativeDriver: true }),
    ]).start();

    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, likes: liked[postId] ? p.likes - 1 : p.likes + 1 } : p))
    );
    setLiked((s) => ({ ...s, [postId]: !s[postId] }));
  };

  const toggleSave = (postId) => {
    const s = ensureAnim(saveScale, postId);
    Animated.sequence([
      Animated.timing(s, { toValue: 1.08, duration: 140, useNativeDriver: true }),
      Animated.timing(s, { toValue: 1, duration: 140, useNativeDriver: true }),
    ]).start();

    setSaved((s) => ({ ...s, [postId]: !s[postId] }));
  };

  const addComment = (postId, text) => {
    if (!text.trim()) return;
    const comment = { id: `c${Date.now()}`, author: 'You', text: text.trim() };
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, comment] } : p)));
  };

  const sharePost = async (post) => {
    try {
      await Share.share({
        message: `${post.author}: ${post.content}`,
      });
    } catch (e) {
      console.warn('Share failed', e);
    }
  };

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (activeTopic && !p.content.toLowerCase().includes(activeTopic.toLowerCase())) return false;
      if (query && !p.content.toLowerCase().includes(query.toLowerCase()) && !p.author.toLowerCase().includes(query.toLowerCase())) return false;
      if (selectedGroup && p.group !== selectedGroup.name) return false;
      return true;
    }).sort((a,b)=> (b.pinned?1:0) - (a.pinned?1:0)); // pinned first
  }, [posts, query, activeTopic, selectedGroup]);

  const renderPost = ({ item, index }) => {
    const translateY = listAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [20 + index * 6, 0],
    });
    const opacity = listAnim.interpolate({ inputRange: [0,1], outputRange: [0,1] });

    const likeAnim = ensureAnim(likeScale, item.id);
    const saveAnim = ensureAnim(saveScale, item.id);

    return (
      <Animated.View style={[styles.postCardWrap, { transform: [{ translateY }], opacity }]}>
        <Pressable
          onPress={() => setModalPost(item)}
          style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.995 : 1 }] }]}
        >
          <View style={[styles.postCard, item.pinned && styles.pinnedCard]}>
            <View style={styles.postHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.author[0]}</Text>
              </View>

              <View style={{ flex: 1, marginRight: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View>
                    <Text style={styles.postAuthor}>{item.author}</Text>
                    <Text style={styles.postMeta}>{item.group} • {item.time}</Text>
                  </View>
                  {item.pinned && <View style={styles.pinnedPill}><Ionicons name="push" size={12} color="#fff" /><Text style={styles.pinnedText}>Pinned</Text></View>}
                </View>
              </View>
            </View>

            <Text style={styles.postContent} numberOfLines={4}>{item.content}</Text>

            <View style={styles.postFooter}>
              <TouchableOpacity style={styles.smallAction} onPress={() => toggleLike(item.id)}>
                <Animated.View style={{ transform: [{ scale: likeAnim }] }}>
                  <Text style={[styles.actionText, liked[item.id] && styles.liked]}>{liked[item.id] ? '♥' : '♡'} {item.likes}</Text>
                </Animated.View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.smallAction} onPress={() => setModalPost(item)}>
                <Text style={styles.actionText}>💬 {item.comments.length}</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.smallAction} onPress={() => sharePost(item)}>
                <Text style={styles.actionText}>🔗 Share</Text>
              </TouchableOpacity>

              <Animated.View style={{ transform: [{ scale: saveAnim }] }}>
                <TouchableOpacity style={[styles.smallAction, { marginLeft: 'auto' }]} onPress={() => toggleSave(item.id)}>
                  <Text style={[styles.actionText, saved[item.id] && styles.saved]}>{saved[item.id] ? 'Bookmarked' : 'Save'}</Text>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </View>
        </Pressable>
      </Animated.View>
    );
  };

  const renderGroup = ({ item }) => {
    const active = selectedGroup?.id === item.id;
    return (
      <TouchableOpacity
        style={[styles.groupCard, active && styles.groupCardActive]}
        onPress={() => setSelectedGroup(active ? null : item)}
      >
        <Text style={[styles.groupTitle, active && styles.groupTitleActive]}>{item.name}</Text>
        <Text style={styles.groupDesc}>{item.desc}</Text>
      </TouchableOpacity>
    );
  };

  /* modal comment composer state handled here to keep optimistic UI */
  return (
    <SafeAreaView style={[styles.safe, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.heading}>Community</Text>
          <TouchableOpacity style={styles.headerBtn} onPress={() => { setSelectedGroup(null); setActiveTopic(null); setQuery(''); }}>
            <Ionicons name="refresh" size={18} color={COLORS.muted} />
          </TouchableOpacity>
        </View>

        {/* Search row */}
        <View style={styles.searchRow}>
          <TextInput
            placeholder="Search posts or authors..."
            placeholderTextColor="#9aa0ad"
            value={query}
            onChangeText={(t) => setQuery(t)}
            style={styles.searchInput}
          />
          <TouchableOpacity style={styles.clearBtn} onPress={() => { setQuery(''); setActiveTopic(null); setSelectedGroup(null); }}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        </View>

        {/* Hot topics */}
        <View style={{ paddingVertical: 8 }}>
          <FlatList
            data={HOT_TOPICS}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(t) => t}
            contentContainerStyle={{ paddingLeft: 8 }}
            renderItem={({ item }) => {
              const active = activeTopic === item;
              return (
                <TouchableOpacity
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setActiveTopic(active ? null : item)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{item}</Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>

        {/* Industry groups */}
        <View style={styles.groupsHeader}>
          <Text style={styles.subheading}>Industry groups</Text>
          <TouchableOpacity onPress={() => { /* open groups screen if exists */ }}>
            <Text style={styles.viewAll}>View all</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          data={INDUSTRY_GROUPS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(g) => g.id}
          renderItem={renderGroup}
          contentContainerStyle={{ paddingVertical: 6 }}
        />

        {/* new post area compressed into single upload button + FAB */}
        <View style={styles.inputContainer}>
          <TextInput
            placeholder={`Share with ${selectedGroup ? selectedGroup.name : 'Community'}...`}
            placeholderTextColor="#9aa0ad"
            style={styles.input}
            value={newPost}
            onChangeText={setNewPost}
            multiline
          />
          <TouchableOpacity style={styles.postButton} onPress={addPost}>
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* posts list */}
        <FlatList
          data={filteredPosts}
          renderItem={renderPost}
          keyExtractor={(i) => i.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 120, paddingTop: 8 }}
        />

        {/* floating action button for quick post or create group */}
        <TouchableOpacity style={styles.fab} onPress={() => { /* open new post or composer modal as alternative */ }}>
          <Ionicons name="create" size={20} color="#fff" />
        </TouchableOpacity>

        {/* Post modal */}
        <PostModal
          post={modalPost}
          onClose={() => setModalPost(null)}
          onAddComment={(postId, text) => { addComment(postId, text); }}
          onToggleLike={(id) => toggleLike(id)}
          onToggleSave={(id) => toggleSave(id)}
        />
      </View>
    </SafeAreaView>
  );
}

/* ---------- Post modal component ---------- */
function PostModal({ post, onClose, onAddComment, onToggleLike, onToggleSave }) {
  const [comment, setComment] = useState('');
  const scale = useRef(new Animated.Value(0.96)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (post) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 8 }),
      ]).start();
    } else {
      opacity.setValue(0); scale.setValue(0.96);
      setComment('');
    }
  }, [post, opacity, scale]);

  if (!post) return null;

  return (
    <Modal visible={!!post} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Animated.View style={[styles.modalCard, { transform: [{ scale }], opacity }]}>
          <View style={styles.modalHeaderRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={styles.avatar}><Text style={styles.avatarText}>{post.author[0]}</Text></View>
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.postAuthor}>{post.author}</Text>
                <Text style={styles.postMeta}>{post.group} • {post.time}</Text>
              </View>
            </View>

            <TouchableOpacity onPress={onClose}><Text style={styles.modalClose}>Close</Text></TouchableOpacity>
          </View>

          <Text style={styles.postContentModal}>{post.content}</Text>

          <View style={{ height: 12 }} />

          <Text style={styles.commentTitle}>Comments</Text>
          <View style={{ maxHeight: 160 }}>
            {post.comments.length === 0 ? (
              <Text style={styles.noComments}>No comments yet — be the first!</Text>
            ) : (
              post.comments.map((c) => (
                <View key={c.id} style={styles.commentRow}>
                  <View style={styles.commentAvatar}><Text style={styles.commentAvatarText}>{c.author[0]}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.commentAuthor}>{c.author}</Text>
                    <Text style={styles.commentText}>{c.text}</Text>
                  </View>
                </View>
              ))
            )}
          </View>

          <View style={styles.commentComposerModal}>
            <TextInput
              placeholder="Write a comment..."
              placeholderTextColor="#9aa0ad"
              value={comment}
              onChangeText={setComment}
              style={styles.commentInputModal}
            />
            <TouchableOpacity
              style={styles.commentSendModal}
              onPress={() => {
                onAddComment(post.id, comment);
                setComment('');
              }}
            >
              <Ionicons name="send" size={18} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.modalActionBtn} onPress={() => onToggleLike(post.id)}>
              <Ionicons name="heart-outline" size={18} color="#fff" />
              <Text style={styles.modalActionText}>Like</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.modalActionBtn} onPress={() => onToggleSave(post.id)}>
              <Ionicons name="bookmark-outline" size={18} color="#fff" />
              <Text style={styles.modalActionText}>Save</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.modalActionBtn} onPress={() => { Share.share({ message: `${post.author}: ${post.content}` }); }}>
              <Ionicons name="share-outline" size={18} color="#fff" />
              <Text style={styles.modalActionText}>Share</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

/* ---------- styles ---------- */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: 16 },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { fontSize: 26, fontWeight: '900', color: COLORS.text },
  headerBtn: { padding: 8 },

  searchRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  searchInput: { flex: 1, backgroundColor: COLORS.card, color: COLORS.text, borderRadius: 12, paddingHorizontal: 12, paddingVertical: Platform.OS === 'ios' ? 12 : 8 },
  clearBtn: { marginLeft: 8, padding: 6 },
  clearText: { color: COLORS.muted },

  chip: {
    backgroundColor: '#071726',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#071726',
  },
  chipActive: { backgroundColor: COLORS.soft, borderColor: COLORS.accent },
  chipText: { color: COLORS.muted },
  chipTextActive: { color: COLORS.accentLight, fontWeight: '800' },

  groupsHeader: { marginTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subheading: { color: COLORS.muted, fontWeight: '700' },
  viewAll: { color: COLORS.muted },

  groupCard: { width: 150, backgroundColor: COLORS.card, padding: 12, borderRadius: 12, marginRight: 10, borderWidth: 1, borderColor: '#071726' },
  groupCardActive: { borderColor: COLORS.accent, shadowColor: COLORS.accent, elevation: 6 },
  groupTitle: { color: COLORS.text, fontWeight: '800' },
  groupTitleActive: { color: COLORS.accentLight },
  groupDesc: { color: COLORS.muted, marginTop: 6 },

  inputContainer: { flexDirection: 'row', marginTop: 12, backgroundColor: COLORS.card, borderRadius: 12, overflow: 'hidden', alignItems: 'center', borderWidth: 1, borderColor: '#071726' },
  input: { flex: 1, padding: 12, color: COLORS.text, maxHeight: 100 },
  postButton: { paddingHorizontal: 16, backgroundColor: COLORS.accent, height: 48, alignItems: 'center', justifyContent: 'center' },
  postButtonText: { color: '#fff', fontWeight: '800' },

  /* posts */
  postCardWrap: { marginBottom: 12 },
  postCard: { backgroundColor: COLORS.card, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: '#0b2a3f' },
  pinnedCard: { borderColor: COLORS.accent, shadowColor: COLORS.accent, elevation: 4 },

  postHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  avatar: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#051226', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  avatarText: { color: COLORS.accent, fontWeight: '900', fontSize: 18 },
  postAuthor: { color: COLORS.text, fontWeight: '900' },
  postMeta: { color: COLORS.muted, fontSize: 12 },
  pinnedPill: { backgroundColor: COLORS.accent, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
  pinnedText: { color: '#fff', marginLeft: 6, fontWeight: '800', fontSize: 12 },

  postContent: { color: '#dfeeff', fontSize: 15, marginVertical: 6 },

  postFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  smallAction: { marginRight: 16 },
  actionText: { color: COLORS.muted, fontWeight: '700' },
  liked: { color: COLORS.danger },
  saved: { color: COLORS.accentLight },

  /* FAB */
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: COLORS.accent,
  },

  /* modal */
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 720, backgroundColor: COLORS.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#08223a' },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalClose: { color: COLORS.accent, fontWeight: '800' },

  postContentModal: { color: '#dfeeff', fontSize: 15 },

  commentTitle: { color: COLORS.text, fontWeight: '900', marginTop: 12, marginBottom: 6 },
  noComments: { color: COLORS.muted },

  commentRow: { flexDirection: 'row', marginBottom: 10, alignItems: 'flex-start' },
  commentAvatar: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#051226', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  commentAvatarText: { color: COLORS.accent, fontWeight: '800' },
  commentAuthor: { color: COLORS.text, fontWeight: '800' },
  commentText: { color: '#dfeeff' },

  commentComposerModal: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  commentInputModal: { flex: 1, backgroundColor: COLORS.soft, color: COLORS.text, padding: 10, borderRadius: 10 },
  commentSendModal: { marginLeft: 8, backgroundColor: COLORS.accent, padding: 10, borderRadius: 10 },

  modalActions: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 12 },
  modalActionBtn: { alignItems: 'center' },
  modalActionText: { color: COLORS.muted, marginTop: 6 },
});
