import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { FormField } from '@/components/form-field';
import { FormSheet } from '@/components/form-sheet';
import { PageHeader } from '@/components/page-header';
import { cardShadow, Palette, Radius } from '@/constants/theme';
import {
  createHealthRecord,
  deleteHealthRecord,
  getHealthRecords,
  getMembers,
  updateHealthRecord,
} from '@/lib/api';
import { todayISO } from '@/lib/format';
import type { HealthKind, HealthRecord, Profile } from '@/lib/types';
import { isValidISODate } from '@/lib/validation';
import { useAuth } from '@/providers/auth-provider';

const kinds: { value: HealthKind; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'appointment', label: 'Cita', icon: 'calendar-outline' },
  { value: 'medication', label: 'Medicina', icon: 'medkit-outline' },
  { value: 'symptom', label: 'Síntoma', icon: 'pulse-outline' },
  { value: 'other', label: 'Otro', icon: 'document-text-outline' },
];

const kindMap = Object.fromEntries(kinds.map((item) => [item.value, item])) as Record<
  HealthKind,
  (typeof kinds)[number]
>;

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function HealthScreen() {
  const { user } = useAuth();
  const familyId = user?.familyId ?? null;

  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(!!familyId);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<HealthRecord | null>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<HealthKind>('appointment');
  const [memberId, setMemberId] = useState<string | null>(null);
  const [recordDate, setRecordDate] = useState(todayISO());
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<{ title?: string; date?: string; notes?: string }>(
    {}
  );
  const [filter, setFilter] = useState<HealthKind | 'all'>('all');

  const filteredRecords =
    filter === 'all' ? records : records.filter((record) => record.kind === filter);

  useEffect(() => {
    if (!familyId) return;

    let active = true;

    (async () => {
      try {
        const [nextRecords, nextMembers] = await Promise.all([
          getHealthRecords(familyId),
          getMembers(familyId),
        ]);
        if (!active) return;
        setRecords(nextRecords);
        setMembers(nextMembers);
        setError(null);
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error ? loadError.message : 'No se pudo cargar el historial de salud.'
        );
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [familyId]);

  const membersById = useMemo(() => {
    const map = new Map<string, Profile>();
    for (const member of members) map.set(member.id, member);
    return map;
  }, [members]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setKind('appointment');
    setMemberId(null);
    setRecordDate(todayISO());
    setNotes('');
    setFormError({});
    setSheetOpen(true);
  };

  const openEdit = (record: HealthRecord) => {
    setEditing(record);
    setTitle(record.title);
    setKind(record.kind);
    setMemberId(record.member_id);
    setRecordDate(record.record_date);
    setNotes(record.notes ?? '');
    setFormError({});
    setSheetOpen(true);
  };

  const validate = () => {
    const next: { title?: string; date?: string; notes?: string } = {};

    if (!title.trim()) next.title = 'Escribe un título.';
    else if (title.trim().length > 120) next.title = 'Máximo 120 caracteres.';

    if (!isValidISODate(recordDate.trim())) next.date = 'Usa el formato AAAA-MM-DD.';
    if (notes.trim().length > 2000) next.notes = 'Máximo 2000 caracteres.';

    setFormError(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!familyId || !user || submitting || !validate()) return;

    setSubmitting(true);

    try {
      if (editing) {
        const updated = await updateHealthRecord({
          recordId: editing.id,
          title,
          kind,
          memberId,
          recordDate: recordDate.trim(),
          notes,
        });
        setRecords((current) =>
          current.map((item) => (item.id === updated.id ? updated : item))
        );
      } else {
        const created = await createHealthRecord({
          familyId,
          userId: user.id,
          title,
          kind,
          memberId,
          recordDate: recordDate.trim(),
          notes,
        });
        setRecords((current) => [created, ...current]);
      }
      setSheetOpen(false);
      setError(null);
    } catch (saveError) {
      setFormError({
        title:
          saveError instanceof Error ? saveError.message : 'No se pudo guardar el registro.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (record: HealthRecord) => {
    Alert.alert('Eliminar registro', `¿Querés eliminar "${record.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const previous = records;
          setRecords((current) => current.filter((item) => item.id !== record.id));

          try {
            await deleteHealthRecord(record.id);
          } catch (deleteError) {
            setRecords(previous);
            setError(
              deleteError instanceof Error
                ? deleteError.message
                : 'No se pudo eliminar el registro.'
            );
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <PageHeader
          title="Salud"
          subtitle="Citas, medicinas y notas de la familia"
          onBack={() => router.back()}
          actionIcon="add"
          actionLabel="Nuevo registro"
          onAction={openCreate}
        />

        {error ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={15} color={Palette.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {!loading && familyId && records.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}>
            <Pressable
              onPress={() => setFilter('all')}
              style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}>
              <Text
                style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
                Todos
              </Text>
            </Pressable>
            {kinds.map((item) => {
              const active = filter === item.value;
              return (
                <Pressable
                  key={item.value}
                  onPress={() => setFilter(item.value)}
                  style={[styles.filterChip, active && styles.filterChipActive]}>
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Palette.coralDeep} />
          </View>
        ) : !familyId ? (
          <EmptyState
            icon="people-outline"
            title="Sin familia"
            message="Necesitas pertenecer a una familia para guardar registros de salud."
          />
        ) : records.length === 0 ? (
          <EmptyState
            icon="medkit-outline"
            title="Sin registros de salud"
            message="Guarda citas médicas, medicamentos o síntomas importantes."
            actionLabel="Agregar registro"
            onAction={openCreate}
          />
        ) : filteredRecords.length === 0 ? (
          <EmptyState
            icon="funnel-outline"
            title="Sin resultados"
            message="No hay registros de este tipo."
          />
        ) : (
          <View style={styles.list}>
            {filteredRecords.map((record) => {
              const config = kindMap[record.kind];
              const member = record.member_id ? membersById.get(record.member_id) : null;

              return (
                <Pressable
                  key={record.id}
                  onPress={() => openEdit(record)}
                  style={({ pressed }) => [styles.recordCard, pressed && styles.pressed]}>
                  <View style={styles.recordHeader}>
                    <View style={styles.recordIcon}>
                      <Ionicons name={config.icon} size={19} color={Palette.mintStrong} />
                    </View>
                    <View style={styles.recordInfo}>
                      <Text style={styles.recordTitle}>{record.title}</Text>
                      <Text style={styles.recordMeta}>
                        {config.label} · {formatDate(record.record_date)}
                      </Text>
                    </View>
                    <Pressable onPress={() => handleDelete(record)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={17} color={Palette.textMuted} />
                    </Pressable>
                  </View>
                  {member ? (
                    <View style={styles.memberRow}>
                      <Ionicons name="person-outline" size={14} color={Palette.textMuted} />
                      <Text style={styles.memberText}>{member.display_name}</Text>
                    </View>
                  ) : null}
                  {record.notes ? (
                    <Text style={styles.recordNotes} numberOfLines={3}>
                      {record.notes}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <FormSheet
        visible={sheetOpen}
        title={editing ? 'Editar registro' : 'Nuevo registro de salud'}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleSave}
        submitting={submitting}>
        <FormField
          label="Título"
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            setFormError((current) => ({ ...current, title: undefined }));
          }}
          placeholder="Ej. Cita con el pediatra"
          maxLength={120}
          error={formError.title}
          autoFocus
        />

        <View style={styles.selectorBlock}>
          <Text style={styles.selectorLabel}>Tipo</Text>
          <View style={styles.chipRow}>
            {kinds.map((item) => {
              const active = kind === item.value;
              return (
                <Pressable
                  key={item.value}
                  onPress={() => setKind(item.value)}
                  style={[styles.chip, active && styles.chipActive]}>
                  <Ionicons
                    name={item.icon}
                    size={14}
                    color={active ? Palette.white : Palette.textMuted}
                  />
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <FormField
          label="Fecha"
          value={recordDate}
          onChangeText={(value) => {
            setRecordDate(value);
            setFormError((current) => ({ ...current, date: undefined }));
          }}
          placeholder="AAAA-MM-DD"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          error={formError.date}
        />

        <View style={styles.selectorBlock}>
          <Text style={styles.selectorLabel}>Miembro (opcional)</Text>
          <View style={styles.chipRow}>
            <Pressable
              onPress={() => setMemberId(null)}
              style={[styles.chip, memberId === null && styles.chipActive]}>
              <Ionicons
                name="people"
                size={14}
                color={memberId === null ? Palette.white : Palette.textMuted}
              />
              <Text style={[styles.chipText, memberId === null && styles.chipTextActive]}>
                Familia
              </Text>
            </Pressable>
            {members.map((member) => {
              const active = memberId === member.id;
              return (
                <Pressable
                  key={member.id}
                  onPress={() => setMemberId(member.id)}
                  style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {member.display_name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <FormField
          label="Notas (opcional)"
          value={notes}
          onChangeText={(value) => {
            setNotes(value);
            setFormError((current) => ({ ...current, notes: undefined }));
          }}
          placeholder="Medicamentos, indicaciones o detalles"
          multiline
          maxLength={2000}
          error={formError.notes}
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
    paddingTop: 14,
    paddingBottom: 36,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    color: Palette.danger,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  list: {
    gap: 12,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 14,
  },
  filterChip: {
    borderRadius: Radius.pill,
    backgroundColor: Palette.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  filterChipActive: {
    backgroundColor: Palette.coralDeep,
    borderColor: Palette.coralDeep,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  filterTextActive: {
    color: Palette.white,
  },
  recordCard: {
    gap: 9,
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    padding: 16,
    ...cardShadow,
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  recordIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: Palette.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordInfo: {
    flex: 1,
    gap: 2,
  },
  recordTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: Palette.text,
  },
  recordMeta: {
    fontSize: 11.5,
    color: Palette.textMuted,
    textTransform: 'capitalize',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 8,
  },
  memberText: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  recordNotes: {
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.textMuted,
  },
  pressed: {
    opacity: 0.82,
  },
  selectorBlock: {
    gap: 7,
  },
  selectorLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.text,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: Palette.coralDeep,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  chipTextActive: {
    color: Palette.white,
  },
});
