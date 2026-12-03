import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette, Radius } from '@/constants/theme';
import { useToast } from '@/components/toast';
import { useAuth } from '@/providers/auth-provider';

export default function LoginScreen() {
  const { user, loading: authLoading, signIn } = useAuth();
  const { showToast } = useToast();
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [focused, setFocused] = useState<'username' | 'password' | null>(null);
  const [loading, setLoading] = useState(false);

  if (authLoading) {
    return (
      <View style={[styles.background, styles.loading]}>
        <ActivityIndicator color={Palette.coralDeep} />
      </View>
    );
  }

  if (user) {
    return <Redirect href="/inicio" />;
  }

  const handleSubmit = async () => {
    if (loading) return;

    Keyboard.dismiss();
    setLoading(true);

    const message = await signIn(username, password);

    setLoading(false);

    if (message) {
      showToast('error', message);
    }
  };

  return (
    <View style={styles.background}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>Familya</Text>

            <View style={styles.card}>
              <View style={[styles.inputWrap, focused === 'username' && styles.inputWrapFocused]}>
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={focused === 'username' ? Palette.text : Palette.textMuted}
                />
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  onFocus={() => setFocused('username')}
                  onBlur={() => setFocused(null)}
                  placeholder="Usuario"
                  placeholderTextColor={Palette.placeholder}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="username"
                  maxLength={40}
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  style={styles.input}
                />
              </View>

              <View style={[styles.inputWrap, focused === 'password' && styles.inputWrapFocused]}>
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={focused === 'password' ? Palette.text : Palette.textMuted}
                />
                <TextInput
                  ref={passwordRef}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocused('password')}
                  onBlur={() => setFocused(null)}
                  placeholder="Contraseña"
                  placeholderTextColor={Palette.placeholder}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={128}
                  returnKeyType="go"
                  onSubmitEditing={handleSubmit}
                  style={styles.input}
                />
              </View>

              <Pressable
                onPress={handleSubmit}
                disabled={loading || !username.trim() || !password}
                style={({ pressed }) => [
                  styles.button,
                  pressed && styles.buttonPressed,
                  (loading || !username.trim() || !password) && styles.buttonDisabled,
                ]}>
                {loading ? (
                  <ActivityIndicator color={Palette.white} />
                ) : (
                  <Text style={styles.buttonText}>Entrar</Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
  flex: {
    flex: 1,
  },
  loading: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 36,
  },
  title: {
    fontSize: 52,
    fontWeight: '900',
    letterSpacing: -2.2,
    color: Palette.text,
    textAlign: 'center',
    marginBottom: 30,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    gap: 12,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F4F4F2',
    borderRadius: Radius.md,
    paddingHorizontal: 16,
    height: 52,
  },
  inputWrapFocused: {
    backgroundColor: Palette.fieldFocused,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: Palette.text,
    height: '100%',
  },
  button: {
    height: 52,
    marginTop: 4,
    borderRadius: Radius.md,
    backgroundColor: Palette.text,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Palette.white,
  },
});
