import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useToast } from '@/components/toast';
import { Fonts, Palette } from '@/constants/theme';
import {
  createCalendarEvent,
  deleteCalendarEvent,
  getMonthEvents,
  updateCalendarEvent,
} from '@/lib/api';
import type { CalendarEvent } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

function dateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function CalendarScreen() {
  const today = useMemo(() => new Date(), []);
  const { user } = useAuth();
  const familyId = user?.familyId ?? null;
  const { showToast } = useToast();

  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState(today.getDate());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(!!familyId);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:00');
  const [saving, setSaving] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const monthLabel = `${MONTHS[month]} ${year}`;
  const selectedDate = dateKey(year, month, selectedDay);

  useEffect(() => {
    if (!familyId) return;

    let active = true;

    (async () => {
      setLoading(true);

      try {
        const nextEvents = await getMonthEvents(
          familyId,
          dateKey(year, month, 1),
          dateKey(year, month, daysInMonth)
        );

        if (!active) return;
        setEvents(nextEvents);
        setError(null);
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error ? loadError.message : 'No se pudo cargar el calendario.'
        );
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [familyId, year, month, daysInMonth]);

  const visibleEvents = useMemo(() => (familyId ? events : []), [familyId, events]);

  const eventsByDay = useMemo(() => {
    const grouped = new Map<number, CalendarEvent[]>();

    for (const event of visibleEvents) {
      const day = Number(event.event_date.slice(8, 10));
      const current = grouped.get(day) ?? [];
      current.push(event);
      grouped.set(day, current);
    }

    return grouped;
  }, [visibleEvents]);

  const selectedEvents = eventsByDay.get(selectedDay) ?? [];
  const isLoading = loading && !!familyId;

  const resetForm = () => {
    setEditingEvent(null);
    setTitle('');
    setTime('09:00');
  };

  const changeMonth = (offset: number) => {
    const next = new Date(year, month + offset, 1);
    const maxDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    setViewDate(next);
    setSelectedDay((day) => Math.min(day, maxDay));
    resetForm();
    setSheetOpen(false);
  };

  const openDay = (day: number) => {
    setSelectedDay(day);
    resetForm();
    setSheetOpen(true);
  };

  const openEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    setTitle(event.title);
    setTime(event.event_time.slice(0, 5));
    setSheetOpen(true);
  };

  const handleTimeChange = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    setTime(digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits);
  };

  const addEvent = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle || !familyId || !user || saving) return;

    if (cleanTitle.length > 100) {
      showToast('warning', 'El título no puede superar 100 caracteres.');
      return;
    }

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      showToast('warning', 'Usá una hora válida, por ejemplo 18:30.');
      return;
    }

    setSaving(true);
    try {
      if (editingEvent) {
        const updated = await updateCalendarEvent({
          eventId: editingEvent.id,
          title: cleanTitle,
          eventDate: editingEvent.event_date,
          eventTime: `${time}:00`,
        });

        setEvents((current) =>
          current
            .map((item) => (item.id === updated.id ? updated : item))
            .sort((a, b) =>
              `${a.event_date} ${a.event_time}`.localeCompare(`${b.event_date} ${b.event_time}`)
            )
        );
        resetForm();
        setSheetOpen(false);
        setError(null);
        showToast('success', 'Evento actualizado.');
      } else {
        const created = await createCalendarEvent({
          familyId,
          userId: user.id,
          title: cleanTitle,
          eventDate: selectedDate,
          eventTime: `${time}:00`,
        });

        setEvents((current) =>
          [...current, created].sort((a, b) =>
            `${a.event_date} ${a.event_time}`.localeCompare(`${b.event_date} ${b.event_time}`)
          )
        );
        setTitle('');
        setError(null);
        showToast('success', 'Evento agregado.');
      }
    } catch (createError) {
      showToast(
        'error',
        createError instanceof Error ? createError.message : 'No se pudo guardar el evento.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (event: CalendarEvent) => {
    Alert.alert('Eliminar evento', `¿Eliminar "${event.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const previous = events;
          setEvents((current) => current.filter((item) => item.id !== event.id));

          try {
            await deleteCalendarEvent(event.id);
            showToast('success', 'Evento eliminado.');
          } catch (deleteError) {
            setEvents(previous);
            showToast(
              'error',
              deleteError instanceof Error ? deleteError.message : 'No se pudo eliminar.'
            );
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <Ionicons name="arrow-back" size={20} color={Palette.text} />
        </Pressable>
        <Text style={styles.title}>Calendario</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.monthFilter}>
        <Pressable
          onPress={() => changeMonth(-1)}
          accessibilityRole="button"
          accessibilityLabel="Mes anterior"
          style={({ pressed }) => [styles.monthArrow, pressed && styles.pressed]}>
          <Ionicons name="chevron-back" size={19} color={Palette.tealStrong} />
        </Pressable>
        <Text style={styles.monthLabel}>{monthLabel}</Text>
        <Pressable
          onPress={() => changeMonth(1)}
          accessibilityRole="button"
          accessibilityLabel="Mes siguiente"
          style={({ pressed }) => [styles.monthArrow, pressed && styles.pressed]}>
          <Ionicons name="chevron-forward" size={19} color={Palette.tealStrong} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {error ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={15} color={Palette.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.calendarCard}>
          <View style={styles.weekRow}>
            {WEEKDAYS.map((weekday, index) => (
              <Text key={`${weekday}-${index}`} style={styles.weekday}>
                {weekday}
              </Text>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {Array.from({ length: firstWeekday }, (_, index) => (
              <View key={`blank-${index}`} style={styles.dayCell} />
            ))}

            {Array.from({ length: daysInMonth }, (_, index) => index + 1).map((day) => {
              const isToday =
                year === today.getFullYear() &&
                month === today.getMonth() &&
                day === today.getDate();
              const isSelected = day === selectedDay;
              const dayEvents = eventsByDay.get(day) ?? [];

              return (
                <Pressable
                  key={day}
                  onPress={() => openDay(day)}
                  accessibilityRole="button"
                  accessibilityLabel={`Día ${day}`}
                  accessibilityHint="Crea o revisa eventos"
                  accessibilityState={{ selected: isSelected }}
                  style={styles.dayCell}>
                  <View
                    style={[
                      styles.dayNumberWrap,
                      isToday && styles.todayCircle,
                      isSelected && styles.selectedCircle,
                    ]}>
                    <Text
                      style={[
                        styles.dayNumber,
                        isToday && styles.todayNumber,
                        isSelected && !isToday && styles.selectedNumber,
                      ]}>
                      {day}
                    </Text>
                  </View>
                  <View style={[styles.eventDot, dayEvents.length > 0 && styles.eventDotActive]} />
                </Pressable>
              );
            })}
          </View>

          {isLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={Palette.tealStrong} />
            </View>
          ) : null}
        </View>

        <Text style={styles.hint}>Tocá un día para agregar un evento.</Text>
      </ScrollView>

      <Modal
        visible={sheetOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSheetOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSheetOpen(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetEyebrow}>EVENTOS</Text>
                <Text style={styles.sheetTitle}>
                  {selectedDay} de {MONTHS[month]}
                </Text>
              </View>
              <Pressable
                onPress={() => setSheetOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                style={({ pressed }) => [styles.sheetClose, pressed && styles.pressed]}>
                <Ionicons name="close" size={18} color={Palette.text} />
              </Pressable>
            </View>

            <ScrollView style={styles.eventsList} showsVerticalScrollIndicator={false}>
              {selectedEvents.length > 0 ? (
                selectedEvents.map((event) => (
                  <View key={event.id} style={styles.eventRow}>
                    <View style={styles.eventTime}>
                      <Text style={styles.eventTimeText}>{event.event_time.slice(0, 5)}</Text>
                    </View>
                    <Text style={styles.eventTitle} numberOfLines={2}>
                      {event.title}
                    </Text>
                    <Pressable
                      hitSlop={8}
                      onPress={() => openEditEvent(event)}
                      accessibilityRole="button"
                      accessibilityLabel={`Editar ${event.title}`}>
                      <Ionicons name="create-outline" size={16} color={Palette.textMuted} />
                    </Pressable>
                    <Pressable
                      hitSlop={8}
                      onPress={() => handleDelete(event)}
                      accessibilityRole="button"
                      accessibilityLabel={`Eliminar ${event.title}`}>
                      <Ionicons name="trash-outline" size={16} color={Palette.textMuted} />
                    </Pressable>
                  </View>
                ))
              ) : (
                <Text style={styles.emptyEvents}>Sin eventos todavía.</Text>
              )}
            </ScrollView>

            <View style={styles.form}>
              <View style={styles.formHeader}>
                <Text style={styles.formLabel}>
                  {editingEvent ? 'Editar evento' : 'Nuevo evento'}
                </Text>
                {editingEvent ? (
                  <Pressable onPress={resetForm} hitSlop={8} accessibilityRole="button">
                    <Text style={styles.cancelEdit}>Cancelar edición</Text>
                  </Pressable>
                ) : null}
              </View>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Título del evento"
                placeholderTextColor={Palette.placeholder}
                style={styles.input}
                editable={!!familyId && !saving}
                maxLength={100}
                returnKeyType="next"
              />
              <View style={styles.formRow}>
                <TextInput
                  value={time}
                  onChangeText={handleTimeChange}
                  placeholder="HH:MM"
                  placeholderTextColor={Palette.placeholder}
                  style={[styles.input, styles.timeInput]}
                  editable={!!familyId && !saving}
                  keyboardType="number-pad"
                  maxLength={5}
                  accessibilityLabel="Hora"
                />
                <Pressable
                  onPress={addEvent}
                  disabled={!title.trim() || !familyId || saving}
                  accessibilityRole="button"
                  accessibilityLabel="Agregar evento"
                  style={({ pressed }) => [
                    styles.addButton,
                    (!title.trim() || !familyId || saving) && styles.addButtonDisabled,
                    pressed && styles.pressed,
                  ]}>
                  {saving ? (
                    <ActivityIndicator size="small" color={Palette.white} />
                  ) : (
                    <>
                      <Ionicons
                        name={editingEvent ? 'checkmark' : 'add'}
                        size={19}
                        color={Palette.white}
                      />
                      <Text style={styles.addButtonText}>
                        {editingEvent ? 'Guardar' : 'Agregar'}
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 10,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  headerSpacer: {
    width: 38,
  },
  title: {
    fontFamily: Fonts.serif,
    fontSize: 24,
    fontWeight: '700',
    color: Palette.text,
  },
  monthFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 6,
    paddingVertical: 5,
    gap: 6,
  },
  monthArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    minWidth: 150,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: Palette.text,
    textTransform: 'capitalize',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 24,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: Palette.danger,
  },
  calendarCard: {
    borderRadius: 24,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 14,
    paddingVertical: 18,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekday: {
    width: '14.2857%',
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '700',
    color: Palette.textMuted,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  dayNumberWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayCircle: {
    backgroundColor: Palette.coralDeep,
  },
  selectedCircle: {
    borderWidth: 1.5,
    borderColor: Palette.tealStrong,
  },
  dayNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.text,
  },
  todayNumber: {
    color: Palette.white,
  },
  selectedNumber: {
    color: Palette.tealStrong,
    fontWeight: '700',
  },
  eventDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'transparent',
  },
  eventDotActive: {
    backgroundColor: Palette.tealBright,
  },
  loadingRow: {
    paddingTop: 10,
    alignItems: 'center',
  },
  hint: {
    marginTop: 16,
    textAlign: 'center',
    fontSize: 12,
    color: Palette.textMuted,
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(43, 39, 35, 0.52)',
  },
  sheet: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '86%',
    borderRadius: 26,
    padding: 18,
    gap: 14,
    backgroundColor: Palette.surface,
    shadowColor: '#2B2723',
    shadowOpacity: 0.24,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: Palette.textMuted,
  },
  sheetTitle: {
    marginTop: 2,
    fontFamily: Fonts.serif,
    fontSize: 21,
    fontWeight: '700',
    color: Palette.text,
  },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.surfaceMuted,
  },
  eventsList: {
    maxHeight: 210,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  eventTime: {
    minWidth: 50,
    borderRadius: 8,
    backgroundColor: Palette.tealSoft,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  eventTimeText: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: Palette.tealStrong,
  },
  eventTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Palette.text,
  },
  emptyEvents: {
    paddingVertical: 18,
    textAlign: 'center',
    fontSize: 13,
    color: Palette.textMuted,
  },
  form: {
    gap: 8,
    paddingTop: 2,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  formLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Palette.textMuted,
    textTransform: 'uppercase',
  },
  cancelEdit: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Palette.coralDeep,
  },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.field,
    paddingHorizontal: 13,
    fontSize: 14,
    color: Palette.text,
  },
  formRow: {
    flexDirection: 'row',
    gap: 10,
  },
  timeInput: {
    width: 92,
    textAlign: 'center',
    letterSpacing: 1,
  },
  addButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Palette.tealStrong,
  },
  addButtonDisabled: {
    opacity: 0.45,
  },
  addButtonText: {
    color: Palette.white,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.97 }],
  },
});
