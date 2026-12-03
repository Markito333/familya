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
import { createTrip, deleteTrip, getTrips, updateTrip } from '@/lib/api';
import { money, parseAmount, todayISO } from '@/lib/format';
import type { Trip } from '@/lib/types';
import { isValidISODate } from '@/lib/validation';
import { useAuth } from '@/providers/auth-provider';

type TripErrors = Partial<Record<'destination' | 'start' | 'end' | 'budget' | 'notes', string>>;

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function TripsScreen() {
  const { user } = useAuth();
  const familyId = user?.familyId ?? null;

  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(!!familyId);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Trip | null>(null);
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState(todayISO());
  const [budget, setBudget] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<TripErrors>({});

  useEffect(() => {
    if (!familyId) return;

    let active = true;

    (async () => {
      try {
        const next = await getTrips(familyId);
        if (!active) return;
        setTrips(next);
        setError(null);
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error ? loadError.message : 'No se pudieron cargar los viajes.'
        );
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [familyId]);

  const today = todayISO();
  const upcoming = useMemo(
    () => trips.filter((trip) => trip.end_date >= today).length,
    [trips, today]
  );
  const totalBudget = useMemo(
    () =>
      trips
        .filter((trip) => trip.end_date >= today)
        .reduce((sum, trip) => sum + Number(trip.budget), 0),
    [trips, today]
  );

  const openCreate = () => {
    setEditing(null);
    setDestination('');
    setStartDate(todayISO());
    setEndDate(todayISO());
    setBudget('');
    setNotes('');
    setFormError({});
    setSheetOpen(true);
  };

  const openEdit = (trip: Trip) => {
    setEditing(trip);
    setDestination(trip.destination);
    setStartDate(trip.start_date);
    setEndDate(trip.end_date);
    setBudget(String(trip.budget));
    setNotes(trip.notes ?? '');
    setFormError({});
    setSheetOpen(true);
  };

  const validate = () => {
    const next: TripErrors = {};
    const cleanDestination = destination.trim();
    const cleanStart = startDate.trim();
    const cleanEnd = endDate.trim();
    const parsedBudget = parseAmount(budget || '0');

    if (!cleanDestination) next.destination = 'Escribe un destino.';
    else if (cleanDestination.length > 120) next.destination = 'Máximo 120 caracteres.';

    if (!isValidISODate(cleanStart)) next.start = 'Usa el formato AAAA-MM-DD.';
    if (!isValidISODate(cleanEnd)) next.end = 'Usa el formato AAAA-MM-DD.';
    if (isValidISODate(cleanStart) && isValidISODate(cleanEnd) && cleanEnd < cleanStart) {
      next.end = 'La fecha final no puede ser anterior al inicio.';
    }
    if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
      next.budget = 'Escribe un presupuesto válido.';
    }
    if (notes.trim().length > 2000) next.notes = 'Máximo 2000 caracteres.';

    setFormError(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!familyId || !user || submitting || !validate()) return;

    setSubmitting(true);

    try {
      if (editing) {
        const updated = await updateTrip({
          tripId: editing.id,
          destination,
          startDate: startDate.trim(),
          endDate: endDate.trim(),
          budget: parseAmount(budget || '0'),
          notes,
        });
        setTrips((current) =>
          current
            .map((item) => (item.id === updated.id ? updated : item))
            .sort((a, b) => a.start_date.localeCompare(b.start_date))
        );
      } else {
        const created = await createTrip({
          familyId,
          userId: user.id,
          destination,
          startDate: startDate.trim(),
          endDate: endDate.trim(),
          budget: parseAmount(budget || '0'),
          notes,
        });
        setTrips((current) =>
          [...current, created].sort((a, b) => a.start_date.localeCompare(b.start_date))
        );
      }
      setSheetOpen(false);
      setError(null);
    } catch (saveError) {
      setFormError({
        destination:
          saveError instanceof Error ? saveError.message : 'No se pudo guardar el viaje.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (trip: Trip) => {
    Alert.alert('Eliminar viaje', `¿Querés eliminar el viaje a "${trip.destination}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const previous = trips;
          setTrips((current) => current.filter((item) => item.id !== trip.id));

          try {
            await deleteTrip(trip.id);
          } catch (deleteError) {
            setTrips(previous);
            setError(
              deleteError instanceof Error
                ? deleteError.message
                : 'No se pudo eliminar el viaje.'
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
          title="Viajes"
          subtitle="Próximas aventuras y presupuestos"
          onBack={() => router.back()}
          actionIcon="add"
          actionLabel="Nuevo viaje"
          onAction={openCreate}
        />

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{upcoming}</Text>
            <Text style={styles.statLabel}>Próximos</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{money(totalBudget)}</Text>
            <Text style={styles.statLabel}>Presupuesto</Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={15} color={Palette.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Palette.coralDeep} />
          </View>
        ) : !familyId ? (
          <EmptyState
            icon="people-outline"
            title="Sin familia"
            message="Necesitas pertenecer a una familia para guardar viajes."
          />
        ) : trips.length === 0 ? (
          <EmptyState
            icon="airplane-outline"
            title="Aún no hay viajes"
            message="Planea el próximo viaje familiar y guarda fechas y presupuesto."
            actionLabel="Crear viaje"
            onAction={openCreate}
          />
        ) : (
          <View style={styles.list}>
            {trips.map((trip) => {
              const status =
                trip.end_date < today ? 'Pasado' : trip.start_date > today ? 'Próximo' : 'En curso';
              const active = status === 'En curso';

              return (
                <Pressable
                  key={trip.id}
                  onPress={() => openEdit(trip)}
                  style={({ pressed }) => [styles.tripCard, pressed && styles.pressed]}>
                  <View style={styles.tripHeader}>
                    <View style={[styles.tripIcon, active && styles.tripIconActive]}>
                      <Ionicons
                        name="airplane"
                        size={20}
                        color={active ? Palette.white : Palette.skyStrong}
                      />
                    </View>
                    <View style={styles.tripInfo}>
                      <Text style={styles.tripDestination}>{trip.destination}</Text>
                      <Text style={styles.tripDates}>
                        {formatDate(trip.start_date)} · {formatDate(trip.end_date)}
                      </Text>
                    </View>
                    <Pressable onPress={() => handleDelete(trip)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={17} color={Palette.textMuted} />
                    </Pressable>
                  </View>

                  <View style={styles.tripFooter}>
                    <View style={[styles.statusPill, active && styles.statusPillActive]}>
                      <Text style={[styles.statusText, active && styles.statusTextActive]}>
                        {status}
                      </Text>
                    </View>
                    <Text style={styles.budget}>{money(trip.budget)}</Text>
                  </View>

                  {trip.notes ? (
                    <Text style={styles.tripNotes} numberOfLines={3}>
                      {trip.notes}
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
        title={editing ? 'Editar viaje' : 'Nuevo viaje'}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleSave}
        submitting={submitting}>
        <FormField
          label="Destino"
          value={destination}
          onChangeText={(value) => {
            setDestination(value);
            setFormError((current) => ({ ...current, destination: undefined }));
          }}
          placeholder="Ej. Varadero"
          maxLength={120}
          error={formError.destination}
          autoFocus
        />
        <View style={styles.inlineRow}>
          <View style={styles.inlineField}>
            <FormField
              label="Salida"
              value={startDate}
              onChangeText={(value) => {
                setStartDate(value);
                setFormError((current) => ({ ...current, start: undefined }));
              }}
              placeholder="AAAA-MM-DD"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              error={formError.start}
            />
          </View>
          <View style={styles.inlineField}>
            <FormField
              label="Regreso"
              value={endDate}
              onChangeText={(value) => {
                setEndDate(value);
                setFormError((current) => ({ ...current, end: undefined }));
              }}
              placeholder="AAAA-MM-DD"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              error={formError.end}
            />
          </View>
        </View>
        <FormField
          label="Presupuesto"
          value={budget}
          onChangeText={(value) => {
            setBudget(value);
            setFormError((current) => ({ ...current, budget: undefined }));
          }}
          placeholder="0"
          keyboardType="decimal-pad"
          maxLength={14}
          error={formError.budget}
          hint="Puedes usar coma o punto decimal."
        />
        <FormField
          label="Notas (opcional)"
          value={notes}
          onChangeText={(value) => {
            setNotes(value);
            setFormError((current) => ({ ...current, notes: undefined }));
          }}
          placeholder="Transporte, hospedaje u otros detalles"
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
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    padding: 13,
    gap: 2,
    ...cardShadow,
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
  tripCard: {
    gap: 11,
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    padding: 16,
    ...cardShadow,
  },
  tripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tripIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: Palette.sky,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tripIconActive: {
    backgroundColor: Palette.skyStrong,
  },
  tripInfo: {
    flex: 1,
    gap: 3,
  },
  tripDestination: {
    fontSize: 15.5,
    fontWeight: '700',
    color: Palette.text,
  },
  tripDates: {
    fontSize: 11.5,
    color: Palette.textMuted,
    textTransform: 'capitalize',
  },
  tripFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 10,
  },
  statusPill: {
    borderRadius: Radius.pill,
    backgroundColor: Palette.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusPillActive: {
    backgroundColor: Palette.sky,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  statusTextActive: {
    color: Palette.skyStrong,
  },
  budget: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.text,
  },
  tripNotes: {
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.textMuted,
  },
  pressed: {
    opacity: 0.82,
  },
  inlineRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inlineField: {
    flex: 1,
  },
});
