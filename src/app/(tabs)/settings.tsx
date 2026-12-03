import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormField } from '@/components/form-field';
import { FormSheet } from '@/components/form-sheet';
import { useToast } from '@/components/toast';
import { cardShadow, Palette, Radius } from '@/constants/theme';
import { updateDisplayName, updateFamilyName } from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';

type EditMode = 'profile' | 'family' | null;

export default function SettingsScreen() {
  const { user, family, profile, signOut, refresh } = useAuth();
  const { showToast } = useToast();

  const [editMode, setEditMode] = useState<EditMode>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const name = user?.username ?? 'Usuario';
  const initial = name.charAt(0).toUpperCase();
  const roleLabel = profile?.role === 'admin' ? 'Administrador' : 'Miembro';
  const isAdmin = profile?.role === 'admin';

  const openEdit = (mode: Exclude<EditMode, null>) => {
    setEditMode(mode);
    setEditValue(mode === 'profile' ? name : family?.name ?? '');
    setEditError(null);
  };

  const handleSave = async () => {
    if (!user || !profile || saving || !editMode) return;

    const value = editValue.trim();

    if (!value) {
      setEditError('El nombre no puede estar vacío.');
      return;
    }
    if (value.length > 80) {
      setEditError('El nombre no puede superar 80 caracteres.');
      return;
    }
    if (editMode === 'family' && !family) {
      setEditError('No se encontró la familia.');
      return;
    }

    setSaving(true);

    try {
      if (editMode === 'profile') {
        await updateDisplayName(profile.id, value);
        showToast('success', 'Nombre actualizado.');
      } else if (family) {
        await updateFamilyName(family.id, value);
        showToast('success', 'Familia actualizada.');
      }
      await refresh();
      setEditMode(null);
    } catch (saveError) {
      setEditError(
        saveError instanceof Error ? saveError.message : 'No se pudo guardar el cambio.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Cerrar sesión', '¿Querés salir de tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: () => void signOut(),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>TU CUENTA</Text>
        <Text style={styles.title}>Ajustes</Text>

        <Pressable
          onPress={() => openEdit('profile')}
          style={({ pressed }) => [styles.profileCard, pressed && styles.signOutPressed]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{name}</Text>
            <Text style={styles.profileMeta}>{user?.email ?? 'Cuenta familiar'}</Text>
          </View>
          <View style={styles.tag}>
            <Text style={styles.tagText}>{profile?.role === 'admin' ? 'Admin' : 'Miembro'}</Text>
          </View>
          <Ionicons name="pencil" size={14} color={Palette.textMuted} />
        </Pressable>

        <View style={styles.rows}>
          <Pressable
            onPress={() => openEdit('family')}
            disabled={!isAdmin}
            style={({ pressed }) => [styles.row, pressed && isAdmin && styles.signOutPressed]}>
            <View style={[styles.rowIcon, { backgroundColor: Palette.sky }]}>
              <Ionicons name="people-outline" size={17} color="#6C93B8" />
            </View>
            <Text style={styles.rowLabel}>Familia</Text>
            <Text style={styles.rowValue}>{family?.name ?? 'Sin familia'}</Text>
            {isAdmin ? (
              <Ionicons name="pencil" size={14} color={Palette.textMuted} />
            ) : null}
          </Pressable>
          <View style={styles.divider} />
          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: Palette.mint }]}>
              <Ionicons name="person-outline" size={17} color={Palette.mintStrong} />
            </View>
            <Text style={styles.rowLabel}>Rol</Text>
            <Text style={styles.rowValue}>{roleLabel}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: Palette.mint }]}>
              <Ionicons name="cloud-done-outline" size={17} color={Palette.mintStrong} />
            </View>
            <Text style={styles.rowLabel}>Base de datos</Text>
            <View style={styles.statusPill}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Supabase</Text>
            </View>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Ionicons name="information-circle-outline" size={17} color={Palette.coralDeep} />
          <Text style={styles.infoText}>
            Tu cuenta está conectada a Supabase. Las tareas, gastos y miembros se guardan en la
            nube y se comparten con toda tu familia.
          </Text>
        </View>

        <Pressable
          onPress={handleSignOut}
          style={({ pressed }) => [styles.signOut, pressed && styles.signOutPressed]}>
          <Ionicons name="log-out-outline" size={18} color={Palette.coralDeep} />
          <Text style={styles.signOutText}>Cerrar sesión</Text>
        </Pressable>

        <Text style={styles.version}>FamilApp · v1.0.0</Text>
      </ScrollView>

      <FormSheet
        visible={!!editMode}
        title={editMode === 'family' ? 'Nombre de la familia' : 'Tu nombre'}
        onClose={() => setEditMode(null)}
        onSubmit={handleSave}
        submitting={saving}>
        <FormField
          label={editMode === 'family' ? 'Familia' : 'Nombre visible'}
          value={editValue}
          onChangeText={(value) => {
            setEditValue(value);
            setEditError(null);
          }}
          placeholder={editMode === 'family' ? 'Ej. Familia Pérez' : 'Ej. Ana'}
          maxLength={80}
          error={editError}
          autoFocus
        />
      </FormSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 36,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.1,
    color: Palette.textMuted,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: Palette.text,
    marginTop: 4,
    marginBottom: 24,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: 16,
    ...cardShadow,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Palette.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.coralDeep,
  },
  profileInfo: {
    flex: 1,
    gap: 3,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.text,
    textTransform: 'capitalize',
  },
  profileMeta: {
    fontSize: 12.5,
    color: Palette.textMuted,
  },
  tag: {
    backgroundColor: '#F1F4EE',
    borderRadius: Radius.pill,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.stoneStrong,
  },
  rows: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    paddingHorizontal: 16,
    marginTop: 20,
    ...cardShadow,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '500',
    color: Palette.text,
  },
  rowValue: {
    fontSize: 12.5,
    color: Palette.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
    marginLeft: 46,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EDF7E6',
    borderRadius: Radius.pill,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.mintStrong,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Palette.mintStrong,
  },
  infoCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    padding: 16,
    marginTop: 20,
    ...cardShadow,
  },
  infoText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.textMuted,
  },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    height: 52,
    marginTop: 24,
    ...cardShadow,
  },
  signOutPressed: {
    opacity: 0.75,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '600',
    color: Palette.coralDeep,
  },
  version: {
    textAlign: 'center',
    fontSize: 11,
    color: '#A6ADA5',
    marginTop: 22,
  },
});
