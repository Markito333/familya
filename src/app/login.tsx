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
import { useAuth } from '@/providers/auth-provider';

export default function LoginScreen() {
  const { user, signIn } = useAuth();
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<'username' | 'password' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Redirect href="/inicio" />;
  }

  const handleSubmit = async () => {
    if (loading) return;

    Keyboard.dismiss();
    setError(null);
    setLoading(true);

    const message = await signIn(username, password);

    setLoading(false);

    if (message) {
      setError(message);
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
            <View style={styles.logo}>
              <Ionicons name="home-outline" size={24} color={Palette.text} />
            </View>

            <Text style={styles.title}>FamilApp</Text>
            <Text style={styles.subtitle}>Organiza las tareas de tu hogar.</Text>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Inicia sesión</Text>
              <Text style={styles.cardSubtitle}>Accede para gestionar el día en familia.</Text>

              <Text style={styles.label}>Usuario</Text>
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
                  placeholder="Tu usuario"
                  placeholderTextColor={Palette.placeholder}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="username"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  style={styles.input}
                />
              </View>

              <Text style={[styles.label, styles.labelSpaced]}>Contraseña</Text>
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
                  placeholder="Tu contraseña"
                  placeholderTextColor={Palette.placeholder}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="go"
                  onSubmitEditing={handleSubmit}
                  style={styles.input}
                />
                <Pressable
                  onPress={() => setShowPassword((visible) => !visible)}
                  hitSlop={10}
                  accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={Palette.textMuted}
                  />
                </Pressable>
              </View>

              {error ? (
                <View style={styles.errorRow}>
                  <Ionicons name="alert-circle" size={15} color={Palette.danger} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <Pressable
                onPress={handleSubmit}
                disabled={loading}
                style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
                {loading ? (
                  <ActivityIndicator color={Palette.white} />
                ) : (
                  <>
                    <Text style={styles.buttonText}>Entrar</Text>
                    <Ionicons name="arrow-forward" size={18} color={Palette.white} />
                  </>
                )}
              </Pressable>

              <View style={styles.demoBox}>
                <Ionicons name="key-outline" size={15} color={Palette.textMuted} />
                <Text style={styles.demoText}>
                  Demo: usuario <Text style={styles.demoStrong}>user</Text> · contraseña{' '}
                  <Text style={styles.demoStrong}>user</Text>
                </Text>
              </View>
            </View>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>FamilApp</Text>
              <View style={styles.footerDot} />
              <Text style={styles.footerText}>Acceso demo</Text>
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
  safeArea: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
    gap: 6,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.field,
    marginBottom: 12,
  },
  title: {
    fontSize: 30,
    fontWeight: '600',
    letterSpacing: -0.5,
    color: Palette.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: Palette.textMuted,
    textAlign: 'center',
    marginBottom: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    padding: 24,
    shadowColor: Palette.text,
    shadowOpacity: 0.05,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Palette.text,
  },
  cardSubtitle: {
    fontSize: 13,
    color: Palette.textMuted,
    marginTop: 4,
    marginBottom: 24,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  labelSpaced: {
    marginTop: 16,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.field,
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
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    color: Palette.danger,
  },
  button: {
    height: 52,
    marginTop: 24,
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
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Palette.white,
  },
  demoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Palette.field,
    borderRadius: Radius.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginTop: 18,
  },
  demoText: {
    fontSize: 12.5,
    color: Palette.textMuted,
  },
  demoStrong: {
    fontWeight: '600',
    color: Palette.text,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 24,
  },
  footerText: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  footerDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: Palette.textMuted,
  },
});
