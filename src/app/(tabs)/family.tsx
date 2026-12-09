import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useToast } from '@/components/toast';
import { cardShadow, Palette, Radius } from '@/constants/theme';
import { getMembers, updateMemberRole } from '@/lib/api';
import type { Profile } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

function roleLabel(role: Profile['role']) {
  return role === 'admin' ? 'Administrador' : 'Miembro';
}

function groupCode(code: string) {
  return code.match(/.{1,2}/g)?.join(' ') ?? code;
}

export default function FamilyScreen() {
  const { user, family, profile } = useAuth();
  const { showToast } = useToast();
  const familyId = family?.id ?? null;
  const isAdmin = profile?.role === 'admin';

  const [members, setMembers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(!!familyId);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    if (!familyId) return;

    let cancelled = false;

    (async () => {
      try {
        const nextMembers = await getMembers(familyId);
        if (cancelled) return;
        setMembers(nextMembers);
        setError(null);
      } catch (loadError) {
        if (cancelled) return;
        setError(
          loadError instanceof Error ? loadError.message : 'No se pudieron cargar los miembros.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [familyId]);

  const handleShare = async () => {
    if (!family) return;

    await Share.share({
      message: `Únete a nuestra familia "${family.name}" en FamilApp con el código ${family.invite_code}`,
    });
  };

  const handleRoleToggle = (member: Profile) => {
    if (!isAdmin || member.id === user?.id || savingId) return;

    const nextRole = member.role === 'admin' ? 'member' : 'admin';
    const nextLabel = nextRole === 'admin' ? 'administrador' : 'miembro';

    Alert.alert(
      'Cambiar rol',
      `¿Hacer ${nextLabel} a ${member.display_name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cambiar',
          onPress: async () => {
            setSavingId(member.id);
            try {
              const updated = await updateMemberRole(member.id, nextRole);
              setMembers((current) =>
                current.map((item) => (item.id === updated.id ? updated : item))
              );
              showToast('success', 'Rol actualizado.');
            } catch (roleError) {
              showToast(
                'error',
                roleError instanceof Error ? roleError.message : 'No se pudo cambiar el rol.'
              );
            } finally {
              setSavingId(null);
            }
          },
        },
      ]
    );
  };

  const memberCount = members.length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>TU HOGAR</Text>
        <Text style={styles.title}>Familia</Text>
        <Text style={styles.subtitle}>Las personas que hacen hogar contigo.</Text>

        <View style={styles.familyCard}>
          <View style={styles.familyIcon}>
            <Ionicons name="people" size={26} color={Palette.coralDeep} />
          </View>
          <View style={styles.familyInfo}>
            <Text style={styles.familyName}>{family?.name ?? 'Mi familia'}</Text>
            <Text style={styles.familyMeta}>
              {memberCount} {memberCount === 1 ? 'miembro' : 'miembros'}
            </Text>
          </View>
          <View style={styles.tag}>
            <Text style={styles.tagText}>{profile?.role === 'admin' ? 'Admin' : 'Miembro'}</Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={15} color={Palette.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Miembros</Text>
          <Text style={styles.sectionCount}>{memberCount}</Text>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Palette.coralDeep} />
          </View>
        ) : members.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Todavía no hay miembros en esta familia.</Text>
          </View>
        ) : (
          members.map((member) => {
            const isMe = member.id === user?.id;
            const initial = member.display_name.charAt(0).toUpperCase();

            return (
              <View key={member.id} style={styles.memberCard}>
                <View style={styles.memberAvatar}>
                  <Text style={styles.memberInitial}>{initial}</Text>
                </View>
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{member.display_name}</Text>
                  <Text style={styles.memberRole}>
                    {isMe ? 'Tú · ' : ''}
                    {roleLabel(member.role)}
                  </Text>
                </View>
                {isAdmin && !isMe ? (
                  <Pressable
                    onPress={() => handleRoleToggle(member)}
                    disabled={savingId === member.id}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={
                      member.role === 'admin' ? 'Hacer miembro' : 'Hacer administrador'
                    }
                    style={({ pressed }) => [styles.roleButton, pressed && styles.pressed]}>
                    {savingId === member.id ? (
                      <ActivityIndicator size="small" color={Palette.coralDeep} />
                    ) : (
                      <Ionicons
                        name={member.role === 'admin' ? 'person-outline' : 'shield-outline'}
                        size={18}
                        color={Palette.coralDeep}
                      />
                    )}
                  </Pressable>
                ) : member.role === 'admin' ? (
                  <Ionicons name="shield-checkmark" size={20} color={Palette.mintStrong} />
                ) : (
                  <Ionicons name="person-circle-outline" size={20} color={Palette.textMuted} />
                )}
              </View>
            );
          })
        )}

        <View style={styles.inviteCard}>
          <View style={styles.inviteHeader}>
            <Ionicons name="key-outline" size={16} color={Palette.coralDeep} />
            <Text style={styles.inviteTitle}>Código de invitación</Text>
          </View>
          <Text style={styles.inviteCode}>
            {family?.invite_code ? groupCode(family.invite_code) : '— — — —'}
          </Text>
          <Text style={styles.inviteHint}>
            Comparte este código para que más personas se unan a tu familia.
          </Text>

          <Pressable
            onPress={handleShare}
            disabled={!family}
            style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}>
            <Ionicons name="share-outline" size={16} color={Palette.coralDeep} />
            <Text style={styles.shareText}>Compartir código</Text>
          </Pressable>
        </View>
      </ScrollView>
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
  },
  subtitle: {
    fontSize: 13.5,
    color: Palette.textMuted,
    marginTop: 6,
    marginBottom: 24,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    color: Palette.danger,
  },
  familyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: 16,
    ...cardShadow,
  },
  familyIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: Palette.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  familyInfo: {
    flex: 1,
    gap: 3,
  },
  familyName: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.text,
  },
  familyMeta: {
    fontSize: 12.5,
    color: Palette.textMuted,
  },
  tag: {
    backgroundColor: '#F1F4EE',
    borderRadius: Radius.pill,
    paddingVertical: 6,
    paddingHorizontal: 11,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.stoneStrong,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 28,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.text,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.coralDeep,
    backgroundColor: Palette.coralSoft,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    textAlign: 'center',
    lineHeight: 22,
    overflow: 'hidden',
    paddingHorizontal: 6,
  },
  loadingBox: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    padding: 20,
    ...cardShadow,
  },
  emptyText: {
    fontSize: 13,
    color: Palette.textMuted,
    textAlign: 'center',
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 10,
    ...cardShadow,
  },
  memberAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberInitial: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.coralDeep,
  },
  memberInfo: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '600',
    color: Palette.text,
    textTransform: 'capitalize',
  },
  memberRole: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  roleButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.coralSoft,
  },
  inviteCard: {
    marginTop: 22,
    borderRadius: Radius.lg,
    backgroundColor: '#FFFFFF',
    padding: 18,
    alignItems: 'center',
    gap: 6,
    ...cardShadow,
  },
  inviteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inviteTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.coralDeep,
  },
  inviteCode: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 3,
    color: Palette.text,
    marginVertical: 2,
  },
  inviteHint: {
    fontSize: 11.5,
    color: Palette.textMuted,
    textAlign: 'center',
    lineHeight: 17,
    maxWidth: 280,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    backgroundColor: Palette.coralSoft,
  },
  shareText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.coralDeep,
  },
  pressed: {
    opacity: 0.8,
  },
});
