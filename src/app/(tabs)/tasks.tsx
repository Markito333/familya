import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormField } from '@/components/form-field';
import { FormSheet } from '@/components/form-sheet';
import { cardShadow, Palette, Radius } from '@/constants/theme';
import {
  createTask,
  deleteTask,
  getMembers,
  getTasks,
  setTaskStatus,
  updateTask,
} from '@/lib/api';
import type { Profile, Task } from '@/lib/types';
import { isValidISODate } from '@/lib/validation';
import { useAuth } from '@/providers/auth-provider';

type StatTone = 'peach' | 'mint';
type Filter = 'all' | 'pending' | 'completed';

const toneStyles: Record<StatTone, { background: string; icon: string; accent: string }> = {
  peach: { background: '#F5EFE4', icon: 'time-outline', accent: Palette.stoneStrong },
  mint: { background: '#EDF7E6', icon: 'checkmark-circle-outline', accent: Palette.mintStrong },
};

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'pending', label: 'Pendientes' },
  { value: 'completed', label: 'Completadas' },
];

function StatCard({ tone, value, label }: { tone: StatTone; value: string; label: string }) {
  const config = toneStyles[tone];

  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconWrap, { backgroundColor: `${config.accent}1F` }]}>
        <Ionicons name={config.icon as never} size={16} color={config.accent} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function formatDate(value: string | null) {
  if (!value) return null;
  return new Date(`${value}T00:00:00`).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

export default function TasksScreen() {
  const { user } = useAuth();
  const familyId = user?.familyId ?? null;
  const ownerName = user?.username ?? 'Usuario';

  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [title, setTitle] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(!!familyId);
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState<string | null>(null);
  const [formError, setFormError] = useState<{
    title?: string;
    description?: string;
    dueDate?: string;
  }>({});

  const today = new Date()
    .toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
    .toUpperCase();

  useEffect(() => {
    if (!familyId) return;

    let cancelled = false;

    (async () => {
      try {
        const [nextTasks, nextMembers] = await Promise.all([
          getTasks(familyId),
          getMembers(familyId),
        ]);
        if (cancelled) return;
        setTasks(nextTasks);
        setMembers(nextMembers);
        setError(null);
      } catch (loadError) {
        if (cancelled) return;
        setError(
          loadError instanceof Error ? loadError.message : 'No se pudieron cargar las tareas.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [familyId]);

  const membersById = useMemo(() => {
    const map = new Map<string, Profile>();
    for (const member of members) map.set(member.id, member);
    return map;
  }, [members]);

  const pending = tasks.filter((task) => task.status === 'pending').length;
  const completed = tasks.filter((task) => task.status === 'completed').length;
  const visibleTasks = tasks.filter((task) => {
    if (filter === 'pending') return task.status === 'pending';
    if (filter === 'completed') return task.status === 'completed';
    return true;
  });

  const resetForm = () => {
    setFormTitle('');
    setDescription('');
    setDueDate('');
    setAssigneeId(null);
    setFormError({});
  };

  const openCreate = () => {
    setEditing(null);
    resetForm();
    setSheetOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setFormTitle(task.title);
    setDescription(task.description ?? '');
    setDueDate(task.due_date ?? '');
    setAssigneeId(task.assignee_id);
    setFormError({});
    setSheetOpen(true);
  };

  const handleQuickAdd = async () => {
    const value = title.trim();
    if (!value || !familyId || !user || quickSubmitting) return;
    if (value.length > 120) {
      setError('El título no puede superar 120 caracteres.');
      return;
    }

    setQuickSubmitting(true);

    try {
      const task = await createTask({ familyId, userId: user.id, title: value });
      setTasks((previous) => [task, ...previous]);
      setTitle('');
      setError(null);
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : 'No se pudo crear la tarea.');
    } finally {
      setQuickSubmitting(false);
    }
  };

  const validate = () => {
    const next: { title?: string; description?: string; dueDate?: string } = {};
    const cleanTitle = formTitle.trim();
    const cleanDescription = description.trim();
    const cleanDate = dueDate.trim();

    if (!cleanTitle) next.title = 'Escribe un título.';
    else if (cleanTitle.length > 120) next.title = 'Máximo 120 caracteres.';

    if (cleanDescription.length > 1000) next.description = 'Máximo 1000 caracteres.';
    if (cleanDate && !isValidISODate(cleanDate)) next.dueDate = 'Usa el formato AAAA-MM-DD.';

    setFormError(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!familyId || !user || submitting || !validate()) return;

    setSubmitting(true);

    try {
      if (editing) {
        const updated = await updateTask({
          taskId: editing.id,
          title: formTitle,
          description,
          assigneeId,
          dueDate: dueDate.trim() || null,
        });
        setTasks((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      } else {
        const created = await createTask({
          familyId,
          userId: user.id,
          title: formTitle,
          description,
          assigneeId,
          dueDate: dueDate.trim() || null,
        });
        setTasks((current) => [created, ...current]);
      }
      setSheetOpen(false);
      setError(null);
    } catch (saveError) {
      setFormError({
        title: saveError instanceof Error ? saveError.message : 'No se pudo guardar la tarea.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (task: Task) => {
    const nextStatus = task.status === 'pending' ? 'completed' : 'pending';
    const previous = tasks;

    setTasks((current) =>
      current.map((item) =>
        item.id === task.id
          ? {
              ...item,
              status: nextStatus,
              completed_at: nextStatus === 'completed' ? new Date().toISOString() : null,
            }
          : item
      )
    );

    try {
      await setTaskStatus(task.id, nextStatus);
    } catch (toggleError) {
      setTasks(previous);
      setError(toggleError instanceof Error ? toggleError.message : 'No se pudo actualizar.');
    }
  };

  const handleDelete = (task: Task) => {
    Alert.alert('Eliminar tarea', `¿Querés eliminar "${task.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const previous = tasks;
          setTasks((current) => current.filter((item) => item.id !== task.id));

          try {
            await deleteTask(task.id);
          } catch (deleteError) {
            setTasks(previous);
            setError(
              deleteError instanceof Error ? deleteError.message : 'No se pudo eliminar la tarea.'
            );
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{today}</Text>
            <Text style={styles.greeting}>Hola, {ownerName}</Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{ownerName.charAt(0)}</Text>
          </View>
        </View>

        <Text style={styles.tagline}>
          {pending === 0
            ? 'Todo tranquilo por aquí. Vamos a organizar el día.'
            : `Tienes ${pending} ${pending === 1 ? 'tarea pendiente' : 'tareas pendientes'} para hoy.`}
        </Text>

        <View style={styles.statsRow}>
          <StatCard tone="peach" value={String(pending)} label="Pendientes" />
          <StatCard tone="mint" value={String(completed)} label="Completadas" />
        </View>

        <View style={styles.addCard}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Nueva tarea para la familia"
            placeholderTextColor={Palette.placeholder}
            style={styles.addInput}
            maxLength={120}
            returnKeyType="done"
            onSubmitEditing={handleQuickAdd}
            editable={!!familyId && !quickSubmitting}
          />
          <Pressable
            onPress={handleQuickAdd}
            disabled={!title.trim() || quickSubmitting || !familyId}
            style={({ pressed }) => [
              styles.addButton,
              (!title.trim() || quickSubmitting || !familyId) && styles.addButtonDisabled,
              pressed && styles.pressed,
            ]}>
            {quickSubmitting ? (
              <ActivityIndicator color={Palette.white} size="small" />
            ) : (
              <Ionicons name="add" size={22} color={Palette.white} />
            )}
          </Pressable>
        </View>

        <Pressable
          onPress={openCreate}
          style={({ pressed }) => [styles.detailLink, pressed && styles.pressed]}>
          <Ionicons name="options-outline" size={15} color={Palette.coralDeep} />
          <Text style={styles.detailLinkText}>Agregar con fecha y responsable</Text>
        </Pressable>

        {error ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={15} color={Palette.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tareas de la familia</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{visibleTasks.length}</Text>
          </View>
        </View>

        <View style={styles.filterRow}>
          {filters.map((item) => {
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
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Palette.coralDeep} />
          </View>
        ) : visibleTasks.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons name="checkmark-done" size={30} color={Palette.coralDeep} />
            </View>
            <Text style={styles.emptyTitle}>
              {tasks.length === 0 ? 'Aún no hay tareas' : 'Sin tareas en este filtro'}
            </Text>
            <Text style={styles.emptyText}>
              {tasks.length === 0
                ? 'Agrega la primera tarea para organizar el día en familia.'
                : 'Prueba con otro filtro para ver tus tareas.'}
            </Text>
          </View>
        ) : (
          <View style={styles.listCard}>
            {visibleTasks.map((task, index) => {
              const done = task.status === 'completed';
              const assignee = task.assignee_id ? membersById.get(task.assignee_id) : null;
              const meta = [assignee?.display_name, formatDate(task.due_date)]
                .filter(Boolean)
                .join(' · ');

              return (
                <View key={task.id} style={[styles.taskRow, index > 0 && styles.rowBorder]}>
                  <Pressable
                    onPress={() => handleToggle(task)}
                    hitSlop={6}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: done }}>
                    <Ionicons
                      name={done ? 'checkmark-circle' : 'ellipse-outline'}
                      size={24}
                      color={done ? Palette.mintStrong : Palette.textMuted}
                    />
                  </Pressable>
                  <Pressable style={styles.taskText} onPress={() => openEdit(task)}>
                    <Text style={[styles.taskTitle, done && styles.taskTitleDone]}>
                      {task.title}
                    </Text>
                    {task.description ? (
                      <Text style={styles.taskDescription} numberOfLines={2}>
                        {task.description}
                      </Text>
                    ) : null}
                    {meta ? <Text style={styles.taskMeta}>{meta}</Text> : null}
                  </Pressable>
                  <Pressable onPress={() => handleDelete(task)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={17} color={Palette.textMuted} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <FormSheet
        visible={sheetOpen}
        title={editing ? 'Editar tarea' : 'Nueva tarea'}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleSave}
        submitting={submitting}>
        <FormField
          label="Título"
          value={formTitle}
          onChangeText={(value) => {
            setFormTitle(value);
            setFormError((current) => ({ ...current, title: undefined }));
          }}
          placeholder="Ej. Comprar víveres"
          maxLength={120}
          error={formError.title}
          autoFocus
        />
        <FormField
          label="Descripción (opcional)"
          value={description}
          onChangeText={(value) => {
            setDescription(value);
            setFormError((current) => ({ ...current, description: undefined }));
          }}
          placeholder="Detalles o instrucciones"
          multiline
          maxLength={1000}
          error={formError.description}
        />
        <FormField
          label="Fecha límite (opcional)"
          value={dueDate}
          onChangeText={(value) => {
            setDueDate(value);
            setFormError((current) => ({ ...current, dueDate: undefined }));
          }}
          placeholder="AAAA-MM-DD"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          error={formError.dueDate}
        />

        <View style={styles.selectorBlock}>
          <Text style={styles.selectorLabel}>Responsable</Text>
          <View style={styles.chipRow}>
            <Pressable
              onPress={() => setAssigneeId(null)}
              style={[styles.chip, assigneeId === null && styles.chipActive]}>
              <Text style={[styles.chipText, assigneeId === null && styles.chipTextActive]}>
                Sin asignar
              </Text>
            </Pressable>
            {members.map((member) => {
              const active = assigneeId === member.id;
              return (
                <Pressable
                  key={member.id}
                  onPress={() => setAssigneeId(member.id)}
                  style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {member.display_name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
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
    paddingTop: 12,
    paddingBottom: 36,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.1,
    color: Palette.textMuted,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: Palette.text,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Palette.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.coralDeep,
    textTransform: 'uppercase',
  },
  tagline: {
    fontSize: 13.5,
    color: Palette.textMuted,
    marginTop: 8,
    marginBottom: 22,
    maxWidth: 300,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  statCard: {
    flex: 1,
    borderRadius: Radius.md,
    backgroundColor: '#FFFFFF',
    padding: 12,
    gap: 1,
    ...cardShadow,
  },
  statIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: Palette.text,
  },
  statLabel: {
    fontSize: 11.5,
    color: Palette.textMuted,
  },
  addCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    padding: 8,
    paddingLeft: 14,
    ...cardShadow,
  },
  addInput: {
    flex: 1,
    height: 40,
    fontSize: 14.5,
    color: Palette.text,
  },
  addButton: {
    width: 44,
    height: 40,
    borderRadius: Radius.sm,
    backgroundColor: Palette.coralDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonDisabled: {
    opacity: 0.4,
  },
  detailLink: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
    paddingVertical: 2,
  },
  detailLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.coralDeep,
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.text,
  },
  countBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Palette.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.coralDeep,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    borderRadius: Radius.pill,
    backgroundColor: Palette.surface,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  filterChipActive: {
    backgroundColor: Palette.coralDeep,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  filterTextActive: {
    color: Palette.white,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    paddingVertical: 30,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
    ...cardShadow,
  },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 22,
    backgroundColor: '#FBE7DF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.text,
  },
  emptyText: {
    fontSize: 13,
    color: Palette.textMuted,
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 260,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    paddingHorizontal: 16,
    ...cardShadow,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  taskText: {
    flex: 1,
    gap: 2,
  },
  taskTitle: {
    fontSize: 14.5,
    fontWeight: '500',
    color: Palette.text,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: Palette.textMuted,
  },
  taskDescription: {
    fontSize: 12,
    lineHeight: 17,
    color: Palette.textMuted,
  },
  taskMeta: {
    fontSize: 12,
    color: Palette.textMuted,
    textTransform: 'capitalize',
  },
  pressed: {
    opacity: 0.8,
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
