
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  LayoutAnimation,
  UIManager,
  Keyboard,
  Pressable,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';

// Google Sign-In
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';

// NOTE: Apple Sign-In removed as requested (no import)

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const COLORS = {
  primary: '#6C63FF',
  accent: '#00b4d8',
  bg: '#071428',
  card: '#0B1726',
  text: '#EAF1FF',
  muted: '#9fb0d9',
  inputBg: '#071b2b',
  danger: '#fb7185',
  success: '#34d399',
};

export default function LoginScreen() {
  const navigation = useNavigation();

  // form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // anim values
  const cardAnim = useRef(new Animated.Value(0)).current; // entrance
  const emailFocusAnim = useRef(new Animated.Value(0)).current;
  const passFocusAnim = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(cardAnim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
    (async () => {
      try {
        const saved = await AsyncStorage.getItem('@remember_me');
        if (saved === 'true') {
          const userJson = await AsyncStorage.getItem('@user');
          if (userJson) {
            // If user is saved, auto-redirect (optional)
            navigation.replace('MainTabs');
            return;
          }
          setRemember(true);
        }
      } catch (e) {
        console.warn('remember load failed', e);
      }
    })();
  }, [cardAnim, navigation]);

  // Configure Google Signin once (replace webClientId)
  useEffect(() => {
    GoogleSignin.configure({
      webClientId: 'YOUR_WEB_CLIENT_ID.apps.googleusercontent.com', // <- replace
      offlineAccess: false,
    });
  }, []);

  const validateEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim().toLowerCase());

  const passwordStrength = (pw) => {
    if (!pw) return { label: '', color: '#777' };
    if (pw.length < 6) return { label: 'Too short', color: COLORS.danger };
    const score = [/[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].reduce((s, r) => (r.test(pw) ? s + 1 : s), 0);
    if (pw.length >= 10 && score >= 2) return { label: 'Strong', color: COLORS.success };
    if (pw.length >= 7) return { label: 'Medium', color: COLORS.accent };
    return { label: 'Weak', color: '#f59e0b' };
  };

  const onFocus = (which) => {
    const anim = which === 'email' ? emailFocusAnim : passFocusAnim;
    Animated.timing(anim, { toValue: 1, duration: 200, useNativeDriver: false }).start();
  };
  const onBlur = (which) => {
    const anim = which === 'email' ? emailFocusAnim : passFocusAnim;
    Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: false }).start();
  };

  const pressIn = () => Animated.spring(btnScale, { toValue: 0.96, useNativeDriver: true }).start();
  const pressOut = () => Animated.spring(btnScale, { toValue: 1, friction: 6, useNativeDriver: true }).start();

  const persistRemember = async (val) => {
    try {
      await AsyncStorage.setItem('@remember_me', val ? 'true' : 'false');
      setRemember(val);
    } catch (e) {
      console.warn('persist remember failed', e);
    }
  };

  const onLogin = async () => {
    setErrorMsg('');
    Keyboard.dismiss();
    if (!email || !password) {
      setErrorMsg('Please enter email and password.');
      return;
    }
    if (!validateEmail(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setLoading(true);

    // mock authentication (replace with real API)
    setTimeout(async () => {
      setLoading(false);
      if (email.toLowerCase() === 'user@example.com' && password === 'password123') {
        const user = { name: 'Demo User', email, token: 'mock-token-123', provider: 'local' };
        try {
          await AsyncStorage.setItem('@user', JSON.stringify(user));
          await persistRemember(remember);
        } catch (e) {
          console.warn('Error saving user', e);
        }
        navigation.replace('MainTabs');
      } else {
        setErrorMsg('Incorrect email or password. Try demo credentials.');
      }
    }, 700);
  };

  // --------------------
  // Google Sign-In Handler
  // --------------------
  const onGoogleSignIn = async () => {
    try {
      setErrorMsg('');
      setLoading(true);
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const userInfo = await GoogleSignin.signIn();
      const user = {
        provider: 'google',
        name: userInfo?.user?.name || 'Google User',
        email: userInfo?.user?.email,
        photo: userInfo?.user?.photo,
        idToken: userInfo?.idToken,
      };
      await AsyncStorage.setItem('@user', JSON.stringify(user));
      await persistRemember(true);
      setLoading(false);
      navigation.replace('MainTabs');
    } catch (error) {
      setLoading(false);
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        // user cancelled - ignore
      } else if (error.code === statusCodes.IN_PROGRESS) {
        setErrorMsg('Sign-in already in progress.');
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setErrorMsg('Google Play Services not available.');
      } else {
        console.warn('Google signin error', error);
        setErrorMsg('Google sign-in failed.');
      }
    }
  };

  // quick demo credentials filler
  const useDemo = () => {
    setEmail('user@example.com');
    setPassword('password123');
  };

  const pwStrength = passwordStrength(password);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.select({ ios: 'padding', android: undefined })}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.outer}>
            <Animated.View
              style={[
                styles.header,
                {
                  transform: [
                    {
                      translateY: cardAnim.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }),
                    },
                  ],
                  opacity: cardAnim,
                },
              ]}
            >
              <View style={styles.logo}>
                <Ionicons name="rocket" size={28} color={COLORS.primary} />
              </View>
              <Text style={styles.appTitle}>SkillCircle</Text>
              <Text style={styles.appSubtitle}>Sharpen skills • Earn badges • Ship projects</Text>
            </Animated.View>

            <Animated.View
              style={[
                styles.card,
                {
                  transform: [
                    {
                      translateY: cardAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }),
                    },
                  ],
                  opacity: cardAnim,
                },
              ]}
            >
              <Text style={styles.welcome}>Welcome back</Text>
              <Text style={styles.sub}>Sign in to continue</Text>

              {/* EMAIL */}
              <Animated.View
                style={[
                  styles.inputWrap,
                  {
                    borderColor: emailFocusAnim.interpolate({ inputRange: [0, 1], outputRange: ['transparent', COLORS.primary] }),
                  },
                ]}
              >
                <Ionicons name="mail-outline" size={18} color={COLORS.muted} style={{ marginRight: 8 }} />
                <TextInput
                  value={email}
                  onChangeText={(t) => setEmail(t)}
                  placeholder="Email"
                  placeholderTextColor="#7a8697"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  onFocus={() => onFocus('email')}
                  onBlur={() => onBlur('email')}
                  style={styles.input}
                  accessible
                  accessibilityLabel="Email"
                  returnKeyType="next"
                />
              </Animated.View>

              {/* PASSWORD */}
              <Animated.View
                style={[
                  styles.inputWrap,
                  {
                    borderColor: passFocusAnim.interpolate({ inputRange: [0, 1], outputRange: ['transparent', COLORS.primary] }),
                  },
                ]}
              >
                <Ionicons name="lock-closed-outline" size={18} color={COLORS.muted} style={{ marginRight: 8 }} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password"
                  placeholderTextColor="#7a8697"
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                  onFocus={() => onFocus('pass')}
                  onBlur={() => onBlur('pass')}
                  style={[styles.input, { flex: 1 }]}
                  accessible
                  accessibilityLabel="Password"
                />
                <TouchableOpacity onPress={() => setShowPass((s) => !s)} accessibilityLabel="Toggle password visibility" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name={showPass ? 'eye' : 'eye-off'} size={18} color={COLORS.muted} />
                </TouchableOpacity>
              </Animated.View>

              {/* password strength hint */}
              {pwStrength.label ? (
                <View style={styles.pwRow}>
                  <View style={[styles.pwBar, { backgroundColor: '#12202b' }]}>
                    <View style={[styles.pwFill, { width: `${Math.min(password.length * 7, 100)}%`, backgroundColor: pwStrength.color }]} />
                  </View>
                  <Text style={[styles.pwLabel, { color: pwStrength.color }]}>{pwStrength.label}</Text>
                </View>
              ) : null}

              {/* error box */}
              {errorMsg ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={16} color={COLORS.danger} style={{ marginRight: 8 }} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}

              {/* remember + forgot */}
              <View style={styles.rowBetween}>
                <TouchableOpacity
                  style={styles.remember}
                  onPress={() => persistRemember(!remember)}
                  activeOpacity={0.8}
                  accessibilityLabel="Remember me"
                >
                  <View style={[styles.checkbox, remember && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}>
                    {remember && <Ionicons name="checkmark" size={14} color="#fff" />}
                  </View>
                  <Text style={styles.rememberText}>Remember me</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => Alert.alert('Forgot password', 'This is a demo — no reset flow available.')}>
                  <Text style={styles.linkSmall}>Forgot?</Text>
                </TouchableOpacity>
              </View>

              {/* primary button */}
              <Animated.View style={{ transform: [{ scale: btnScale }], marginTop: 12 }}>
                <Pressable
                  onPress={onLogin}
                  onPressIn={pressIn}
                  onPressOut={pressOut}
                  disabled={loading}
                  accessibilityLabel="Sign in"
                  style={({ pressed }) => [
                    styles.button,
                    pressed && { opacity: 0.9 },
                    loading && { opacity: 0.8 },
                  ]}
                >
                  {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign in</Text>}
                </Pressable>
              </Animated.View>

              <View style={styles.orRow}>
                <View style={styles.line} />
                <Text style={styles.orText}>or continue with</Text>
                <View style={styles.line} />
              </View>

              {/* social - aligned and balanced, Apple removed */}
              <View style={styles.socialRow}>
                <TouchableOpacity
                  style={[styles.socialBtn, { backgroundColor: '#db4437' }]}
                  onPress={onGoogleSignIn}
                  accessibilityLabel="Sign in with Google"
                >
                  <Ionicons name="logo-google" size={18} color="#fff" />
                  <Text style={styles.socialLabel}>Google</Text>
                </TouchableOpacity>

                <TouchableOpacity style={[styles.socialBtn, { backgroundColor: '#1877f2' }]} onPress={() => Alert.alert('Facebook not configured')}>
                  <Ionicons name="logo-facebook" size={18} color="#fff" />
                  <Text style={styles.socialLabel}>Facebook</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.signUpRow}>
                <Text style={styles.small}>Don't have an account?</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                  <Text style={styles.link}> Create one</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity onPress={useDemo} style={styles.demoBtn}>
                <Text style={styles.demoText}>Use demo credentials</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* styles */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  outer: { flex: 1, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 20, justifyContent: 'center' },

  header: { alignItems: 'center', marginBottom: 18 },
  logo: {
    width: 76, height: 76, borderRadius: 18, backgroundColor: '#071726', alignItems: 'center', justifyContent: 'center', marginBottom: 10,
    borderWidth: 1, borderColor: '#0c2340',
  },
  appTitle: { color: COLORS.text, fontSize: 22, fontWeight: '900' },
  appSubtitle: { color: COLORS.muted, fontSize: 13, marginTop: 4 },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 8,
  },

  welcome: { color: COLORS.text, fontSize: 22, fontWeight: '800' },
  sub: { color: COLORS.muted, fontSize: 13, marginBottom: 12 },

  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 12,
    height: 48,
  },
  input: { color: COLORS.text, fontSize: 15, flex: 1, height: '100%' },

  pwRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  pwBar: { flex: 1, height: 6, borderRadius: 6, overflow: 'hidden', backgroundColor: '#081622', marginRight: 10 },
  pwFill: { height: '100%' },
  pwLabel: { fontSize: 12, fontWeight: '700' },

  errorBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#3b0f12', padding: 10, borderRadius: 10, marginBottom: 8 },
  errorText: { color: COLORS.danger, flex: 1 },

  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  remember: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: COLORS.muted, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  rememberText: { color: COLORS.muted },

  linkSmall: { color: COLORS.primary, fontWeight: '700' },

  button: { backgroundColor: COLORS.primary, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 16 },

  orRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  line: { flex: 1, height: 1, backgroundColor: '#071b2b', opacity: 0.9 },
  orText: { paddingHorizontal: 12, color: COLORS.muted, fontSize: 12 },

  socialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  socialBtn: {
    flex: 1,
    marginHorizontal: 6,
    borderRadius: 10,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 8,
  },
  socialLabel: { color: '#fff', marginLeft: 8, fontWeight: '700' },

  signUpRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 14 },
  small: { color: COLORS.muted },
  link: { color: COLORS.primary, fontWeight: '700', marginLeft: 6 },

  demoBtn: { marginTop: 12, alignSelf: 'center' },
  demoText: { color: COLORS.muted, fontSize: 13 },
});
