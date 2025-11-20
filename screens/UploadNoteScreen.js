// screens/UploadNoteScreen.js
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  Animated,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';

// Try to import DocumentPicker if available.
// If not installed, we'll fall back to manual input.
let DocumentPicker = null;
try {
  // eslint-disable-next-line global-require
  DocumentPicker = require('react-native-document-picker');
} catch (e) {
  DocumentPicker = null;
  // console.warn('DocumentPicker not installed — file picking disabled.');
}

const BLUE = {
  bg: '#07172A',
  card: '#0B1B31',
  soft: '#08223A',
  primary: '#2B7BFF',
  primaryDark: '#1f5fd6',
  text: '#EAF1FF',
  muted: '#9fb0d9',
};

const STORAGE_KEY = '@notes';

export default function UploadNoteScreen() {
  const navigation = useNavigation();

  // form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState('PDF');
  const [tags, setTags] = useState('');
  const [desc, setDesc] = useState('');
  const [file, setFile] = useState(null); // { name, uri, size, type }
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // friendly micro animation for button press
  const pressIn = () => Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start();
  const pressOut = () => Animated.spring(scaleAnim, { toValue: 1, friction: 6, useNativeDriver: true }).start();

  useEffect(() => {
    // if user picked a file, attempt to set the 'type' from file extension
    if (file && file.name) {
      const ext = file.name.split('.').pop()?.toUpperCase() ?? '';
      if (['PDF', 'DOC', 'DOCX', 'PPT', 'PPTX'].includes(ext)) setType(ext === 'DOC' ? 'DOCX' : ext);
      else if (['PNG', 'JPG', 'JPEG'].includes(ext)) setType('IMAGE');
      else if (['MP4', 'MOV', 'MKV'].includes(ext)) setType('VIDEO');
    }
  }, [file]);

  // helpers
  const parseTags = (raw) =>
    raw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10); // max 10 tags

  const validate = () => {
    const e = {};
    if (!title.trim()) e.title = 'Title is required';
    if (!category.trim()) e.category = 'Category is required';
    if (!desc.trim()) e.desc = 'Description is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const pickFile = async () => {
    if (!DocumentPicker) {
      Alert.alert(
        'File picker not available',
        'Install react-native-document-picker to enable file selection, or continue and submit the note manually.'
      );
      return;
    }

    try {
      const res = await DocumentPicker.pickSingle({
        type: DocumentPicker.types.allFiles,
        presentationStyle: 'fullScreen',
      });

      // res returns: uri, name, size, type (platform specific)
      setFile({
        name: res.name,
        uri: res.uri,
        size: res.size || null,
        mimeType: res.type || null,
      });

      // set sensible defaults
      if (!title) setTitle(res.name.replace(/\.[^/.]+$/, ''));
      if (!category) setCategory('Notes');
    } catch (err) {
      if (DocumentPicker.isCancel && DocumentPicker.isCancel(err)) {
        // user cancelled
      } else {
        console.warn('Document pick error', err);
        Alert.alert('Error', 'Could not pick file. See console for details.');
      }
    }
  };

  const onSubmit = async () => {
    if (!validate()) return;
    setLoading(true);

    // Small mock "upload" delay so user sees feedback.
    setTimeout(async () => {
      try {
        const note = {
          id: `${Date.now()}`,
          title: title.trim(),
          category: category.trim(),
          type: type.trim(),
          tags: parseTags(tags),
          description: desc.trim(),
          file, // may be null if user didn't pick a file
          uploadedAt: new Date().toISOString(),
          uploadedBy: 'You (local)',
        };

        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        const prev = raw ? JSON.parse(raw) : [];
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([note, ...prev]));

        setLoading(false);
        Alert.alert('Uploaded', 'Note saved locally.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } catch (e) {
        console.warn('save note error', e);
        setLoading(false);
        Alert.alert('Error', 'Could not save note locally.');
      }
    }, 850);
  };

  // present tags as chips
  const tagChips = parseTags(tags);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.heading}>Upload Note</Text>
      <Text style={styles.sub}>Share helpful study material with the community.</Text>

      <View style={styles.row}>
        <TouchableOpacity
          style={styles.pickBtn}
          onPress={pickFile}
          onPressIn={pressIn}
          onPressOut={pressOut}
          accessibilityLabel="Pick file"
        >
          <Animated.View style={{ transform: [{ scale: scaleAnim }], flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="document-attach" size={18} color="#fff" />
            <Text style={styles.pickText}>{file ? 'Change file' : (DocumentPicker ? 'Choose file' : 'Choose (disabled)')}</Text>
          </Animated.View>
        </TouchableOpacity>

        <View style={{ flex: 1, marginLeft: 12 }}>
          {file ? (
            <View style={styles.fileInfo}>
              <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
              {file.size ? <Text style={styles.fileSmall}>{Math.round(file.size / 1024)} KB</Text> : null}
            </View>
          ) : (
            <Text style={styles.noFile}>No file selected</Text>
          )}
        </View>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Title</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Enter title"
          placeholderTextColor={BLUE.muted}
          style={[styles.input, errors.title && styles.inputError]}
          accessibilityLabel="Title"
        />
        {errors.title ? <Text style={styles.errorText}>{errors.title}</Text> : null}

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Category</Text>
            <TextInput
              value={category}
              onChangeText={setCategory}
              placeholder="e.g. React, Algorithms"
              placeholderTextColor={BLUE.muted}
              style={[styles.input, errors.category && styles.inputError]}
              accessibilityLabel="Category"
            />
            {errors.category ? <Text style={styles.errorText}>{errors.category}</Text> : null}
          </View>

          <View style={{ width: 110 }}>
            <Text style={styles.label}>Type</Text>
            <TextInput
              value={type}
              onChangeText={setType}
              placeholder="PDF / DOCX"
              placeholderTextColor={BLUE.muted}
              style={styles.input}
              accessibilityLabel="Type"
            />
          </View>
        </View>

        <Text style={styles.label}>Tags (comma separated)</Text>
        <TextInput
          value={tags}
          onChangeText={setTags}
          placeholder="hooks, redux, interview"
          placeholderTextColor={BLUE.muted}
          style={styles.input}
          accessibilityLabel="Tags"
        />
        <View style={styles.chipsRow}>
          {tagChips.length === 0 ? <Text style={styles.hint}>No tags yet</Text> : tagChips.map((t) => (
            <View key={t} style={styles.chip}><Text style={styles.chipText}>#{t}</Text></View>
          ))}
        </View>

        <Text style={styles.label}>Short description</Text>
        <TextInput
          value={desc}
          onChangeText={setDesc}
          placeholder="Write a short summary..."
          placeholderTextColor={BLUE.muted}
          style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
          multiline
          accessibilityLabel="Description"
        />
        {errors.desc ? <Text style={styles.errorText}>{errors.desc}</Text> : null}

        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <TouchableOpacity
            style={[styles.uploadBtn, loading && { opacity: 0.7 }]}
            onPress={onSubmit}
            disabled={loading}
            accessibilityLabel="Upload note"
          >
            {loading ? (
              <ActivityIndicator color="#071428" />
            ) : (
              <>
                <Ionicons name="cloud-upload" size={18} color="#071428" />
                <Text style={styles.uploadText}>Upload</Text>
              </>
            )}
          </TouchableOpacity>
        </Animated.View>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BLUE.bg },
  heading: { color: BLUE.text, fontSize: 22, fontWeight: '800', marginTop: 14, marginBottom: 6, paddingHorizontal: 16 },
  sub: { color: BLUE.muted, paddingHorizontal: 16, marginBottom: 12 },

  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12 },
  pickBtn: {
    backgroundColor: BLUE.primary,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
  },
  pickText: { color: '#071428', fontWeight: '800', marginLeft: 8 },

  fileInfo: { paddingLeft: 8 },
  fileName: { color: BLUE.text, fontWeight: '800' },
  fileSmall: { color: BLUE.muted, fontSize: 12 },
  noFile: { color: BLUE.muted },

  form: { paddingHorizontal: 16 },
  label: { color: BLUE.muted, marginBottom: 6, fontWeight: '700' },
  input: {
    backgroundColor: BLUE.card,
    color: BLUE.text,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#0b2340',
  },
  inputError: { borderColor: '#fb7185' },
  errorText: { color: '#ffb4b4', marginBottom: 8 },

  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip: { backgroundColor: '#082c54', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, marginRight: 8, marginBottom: 8 },
  chipText: { color: BLUE.primary, fontWeight: '700' },
  hint: { color: '#5f7fa8', fontStyle: 'italic' },

  uploadBtn: {
    marginTop: 6,
    backgroundColor: BLUE.primaryDark,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  uploadText: { color: '#071428', fontWeight: '900', marginLeft: 8 },
});
