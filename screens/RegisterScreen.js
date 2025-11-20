// screens/RegisterScreen.js
import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  Animated,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Pressable,
  LayoutAnimation,
  UIManager,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from 'react-native-vector-icons/Ionicons';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [collegeId, setCollegeId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [role, setRole] = useState('Student');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState({});

  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(anim, { toValue: 1, friction: 8, useNativeDriver: true }).start();
  }, [anim]);

  const pwStrength = (pw) => {
    if (!pw) return { label: '', score: 0 };
    let score = 0;
    if (pw.length >= 8) score += 1;
    if (/[A-Z]/.test(pw)) score += 1;
    if (/[0-9]/.test(pw)) score += 1;
    if (/[^A-Za-z0-9]/.test(pw)) score += 1;
    const label = score <= 1 ? 'Weak' : score === 2 ? 'Medium' : score >= 3 ? 'Strong' : '';
    return { label, score };
  };

  const validate = () => {
    const e = {};
    if (!name.trim()) e.name = 'Full name is required';
    if (!collegeId.trim()) e.collegeId = 'College email is required';
    else if (!collegeId.endsWith('@college.edu')) e.collegeId = 'Use your official college email (…@college.edu)';
    if (!password) e.password = 'Password required';
    if (password && password.length < 6) e.password = 'Password must be at least 6 chars';
    if (!confirmPass) e.confirmPass = 'Confirm password';
    if (password && confirmPass && password !== confirmPass) e.confirmPass = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (!validate()) {
      return;
    }
    setLoading(true);
    // mock network / registration delay
    setTimeout(async () => {
      try {
        // mock user object
        const user = {
          name: name.trim(),
          email: collegeId.trim(),
          role,
          joinedAt: new Date().toISOString(),
          points: 0,
        };
        // save to AsyncStorage (demo)
        await AsyncStorage.setItem('@user', JSON.stringify(user));
        setLoading(false);
        Alert.alert('Welcome', `Hello ${user.name}! Registration successful.`, [
          { text: 'Go to Login', onPress: () => navigation.replace('Login') },
          { text: 'Enter App', onPress: () => navigation.replace('MainTabs') },
        ]);
      } catch (err) {
        setLoading(false);
        console.warn('register error', err);
        Alert.alert('Error', 'Registration failed — try again.');
      }
    }, 900);
  };

  const strength = pwStrength(password);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', android: undefined })} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <Animated.View style={[styles.container, { transform: [{ scale: anim }] }]}>
            <Text style={styles.title}>🚀 Create your SkillCircle account</Text>
            <Text style={styles.subtitle}>Use your official college email to join campus communities</Text>

            <View style={styles.form}>
              <View style={styles.inputRow}>
                <Ionicons name="person-outline" size={18} color="#9fb0d9" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  placeholder="Full Name"
                  placeholderTextColor="#9fb0d9"
                  value={name}
                  onChangeText={setName}
                  accessibilityLabel="Full name"
                  returnKeyType="next"
                />
              </View>
              {errors.name ? <Text style={styles.error}>{errors.name}</Text> : null}

              <View style={styles.inputRow}>
                <Ionicons name="mail-outline" size={18} color="#9fb0d9" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  placeholder="College Email (you@college.edu)"
                  placeholderTextColor="#9fb0d9"
                  value={collegeId}
                  onChangeText={setCollegeId}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  accessibilityLabel="College email"
                  returnKeyType="next"
                />
              </View>
              {errors.collegeId ? <Text style={styles.error}>{errors.collegeId}</Text> : null}

              <View style={styles.inputRow}>
                <Ionicons name="lock-closed-outline" size={18} color="#9fb0d9" style={{ marginRight: 8 }} />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Password"
                  placeholderTextColor="#9fb0d9"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPass}
                  accessibilityLabel="Password"
                  returnKeyType="next"
                />
                <Pressable onPress={() => setShowPass((s) => !s)} style={{ padding: 6 }}>
                  <Ionicons name={showPass ? 'eye' : 'eye-off'} size={18} color="#9fb0d9" />
                </Pressable>
              </View>
              {errors.password ? <Text style={styles.error}>{errors.password}</Text> : null}
              {strength.label ? (
                <View style={styles.pwRow}>
                  <View style={styles.pwBar}>
                    <View style={[styles.pwFill, { width: `${(strength.score / 4) * 100}%`, backgroundColor: strength.score >= 3 ? '#34d399' : strength.score === 2 ? '#f59e0b' : '#fb7185' }]} />
                  </View>
                  <Text style={[styles.pwLabel, { color: strength.score >= 3 ? '#34d399' : strength.score === 2 ? '#f59e0b' : '#fb7185' }]}>{strength.label}</Text>
                </View>
              ) : null}

              <View style={styles.inputRow}>
                <Ionicons name="lock-open-outline" size={18} color="#9fb0d9" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  placeholder="Confirm Password"
                  placeholderTextColor="#9fb0d9"
                  value={confirmPass}
                  onChangeText={setConfirmPass}
                  secureTextEntry
                  accessibilityLabel="Confirm password"
                  returnKeyType="done"
                />
              </View>
              {errors.confirmPass ? <Text style={styles.error}>{errors.confirmPass}</Text> : null}

              <View style={styles.roleRow}>
                <Text style={styles.roleLabel}>Register as</Text>
                <View style={styles.roles}>
                  <TouchableOpacity
                    style={[styles.roleBtn, role === 'Student' && styles.roleBtnActive]}
                    onPress={() => setRole('Student')}
                    accessibilityLabel="Select student role"
                  >
                    <Ionicons name="school-outline" size={16} color={role === 'Student' ? '#071428' : '#bfe0ff'} />
                    <Text style={[styles.roleText, role === 'Student' && styles.roleTextActive]}>Student</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.roleBtn, role === 'Teacher' && styles.roleBtnActive]}
                    onPress={() => setRole('Teacher')}
                    accessibilityLabel="Select teacher role"
                  >
                    <Ionicons name="person-tie-outline" size={16} color={role === 'Teacher' ? '#071428' : '#bfe0ff'} />
                    <Text style={[styles.roleText, role === 'Teacher' && styles.roleTextActive]}>Teacher</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.registerBtn, loading && { opacity: 0.8 }]}
                onPress={handleRegister}
                activeOpacity={0.9}
                accessibilityLabel="Register"
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#071428" /> : <Text style={styles.registerText}>Create account</Text>}
              </TouchableOpacity>

              <View style={styles.loginRow}>
                <Text style={styles.loginText}>Already registered?</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                  <Text style={styles.loginLink}> Sign in</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#071428' },
  container: {
    padding: 18,
    paddingTop: 30,
  },
  title: { color: '#eaf1ff', fontSize: 22, fontWeight: '900', marginBottom: 6, textAlign: 'center' },
  subtitle: { color: '#9fb0d9', textAlign: 'center', marginBottom: 18 },

  form: {
    marginTop: 6,
    backgroundColor: '#061726',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#0b2e57',
  },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#071b33',
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 10,
    height: 48,
  },
  input: {
    color: '#eaf1ff',
    flex: 1,
    fontSize: 15,
  },

  error: { color: '#ffb4b4', fontSize: 12, marginBottom: 8, marginLeft: 6 },

  pwRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  pwBar: { flex: 1, height: 6, backgroundColor: '#041327', borderRadius: 6, overflow: 'hidden', marginRight: 10 },
  pwFill: { height: '100%' },
  pwLabel: { fontSize: 12, fontWeight: '700' },

  roleRow: { marginTop: 6, marginBottom: 12 },
  roleLabel: { color: '#9fb0d9', marginBottom: 8, fontWeight: '700' },
  roles: { flexDirection: 'row', gap: 8 },
  roleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#071b33',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#083055',
  },
  roleBtnActive: { backgroundColor: '#bfe0ff', borderColor: '#9bbfff' },
  roleText: { color: '#bfe0ff', marginLeft: 8, fontWeight: '800' },
  roleTextActive: { color: '#071428' },

  registerBtn: {
    marginTop: 6,
    backgroundColor: '#2b7bff',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  registerText: { color: '#fff', fontWeight: '900', fontSize: 16 },

  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  loginText: { color: '#9fb0d9' },
  loginLink: { color: '#bfe0ff', fontWeight: '800' },
});
