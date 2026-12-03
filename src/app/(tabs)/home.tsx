import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HeroIcon, type HeroIconName } from '@/components/hero-icon';
import { cardShadow, Palette, Radius } from '@/constants/theme';
import {
  getAllExpenses,
  getAccounts,
  getFixedExpenses,
  getIncomes,
  getMembers,
  getTasks,
  monthRange,
} from '@/lib/api';
import { money } from '@/lib/format';
import type { Account, Expense, FixedExpense, Income, Profile, Task } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

type TileProps = {
  icon: HeroIconName;
  value: string;
  label: string;
  caption: string;
  color: string;
  onPress: () => void;
};

function Tile({ icon, value, label, caption, color, onPress }: TileProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
      <View style={styles.tileTop}>
        <View style={[styles.tileIcon, { backgroundColor: `${color}1F` }]}>
          <HeroIcon name={icon} size={16} color={color} strokeWidth={2} />
        </View>
        <HeroIcon name="chevron-right" size={13} color={Palette.textMuted} />
      </View>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileCaption}>{caption}</Text>
    </Pressable>
  );
}

type Movement = {
  id: string;
  type: 'income' | 'expense';
  title: string;
  amount: number;
  date: string;
};

export default function HomeScreen() {
  const { user, family } = useAuth();
  const familyId = user?.familyId ?? null;
  const router = useRouter();
  const usdRate = Number(family?.usd_rate) > 0 ? Number(family?.usd_rate) : 1;

  const [tasks, setTasks] = useState<Task[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [fixedExpenses, setFixedExpenses] = useState<FixedExpense[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(!!familyId);
  const [error, setError] = useState<string | null>(null);

  const name = user?.username ?? 'familia';
  const initial = name.charAt(0).toUpperCase();
  const today = new Date().toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  useEffect(() => {
    if (!familyId) return;

    let cancelled = false;

    (async () => {
      try {
        const [nextTasks, nextExpenses, nextAccounts, nextIncomes, nextFixed, nextMembers] =
          await Promise.all([
            getTasks(familyId),
            getAllExpenses(familyId),
            getAccounts(familyId),
            getIncomes(familyId),
            getFixedExpenses(familyId),
            getMembers(familyId),
          ]);
        if (cancelled) return;
        setTasks(nextTasks);
        setExpenses(nextExpenses);
        setAccounts(nextAccounts);
        setIncomes(nextIncomes);
        setFixedExpenses(nextFixed);
        setMembers(nextMembers);
        setError(null);
      } catch (loadError) {
        if (cancelled) return;
        setError(
          loadError instanceof Error ? loadError.message : 'No se pudo cargar el resumen.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [familyId]);

  const { from, to } = monthRange();

  const totalBalance =
    accounts.reduce((sum, account) => sum + Number(account.initial_amount), 0) +
    incomes.reduce((sum, item) => sum + Number(item.amount), 0) -
    expenses.reduce((sum, item) => sum + Number(item.amount), 0);

  const monthIncomeTotal = incomes
    .filter((item) => item.received_at >= from && item.received_at <= to)
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const monthExpenseTotal = expenses
    .filter((item) => item.spent_at >= from && item.spent_at <= to)
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const pendingTasks = tasks.filter((task) => task.status === 'pending').length;
  const completedTasks = tasks.filter((task) => task.status === 'completed').length;
  const fixedTotal = fixedExpenses
    .filter((item) => item.active)
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const recent = useMemo<Movement[]>(() => {
    const items: Movement[] = [
      ...incomes.map((income) => ({
        id: income.id,
        type: 'income' as const,
        title: income.description,
        amount: Number(income.amount),
        date: income.received_at,
      })),
      ...expenses.map((expense) => ({
        id: expense.id,
        type: 'expense' as const,
        title: expense.description,
        amount: Number(expense.amount),
        date: expense.spent_at,
      })),
    ];

    return items
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
      .slice(0, 4);
  }, [incomes, expenses]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{today.toUpperCase()}</Text>
            <Text style={styles.title}>Hola, {name}</Text>
            <Text style={styles.subtitle}>Resumen de tu hogar</Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color="#10B981" />
          </View>
        ) : (
          <>
            {error ? (
              <View style={styles.errorRow}>
                <Ionicons name="alert-circle" size={15} color={Palette.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => router.push('/expenses')}
              style={({ pressed }) => [styles.moneyCard, pressed && styles.pressed]}>
              <View style={styles.moneyTop}>
                <View style={styles.moneyIcon}>
                  <HeroIcon name="wallet" size={18} color="#10B981" strokeWidth={2} />
                </View>
                <Text style={styles.moneyLabel}>Saldo total</Text>
                <HeroIcon name="chevron-right" size={14} color={Palette.textMuted} />
              </View>
              <Text style={styles.moneyValue}>{money(totalBalance)}</Text>
              <Text style={styles.moneyCup}>
                ≈ {(totalBalance * usdRate).toLocaleString('es-ES', {
                  maximumFractionDigits: 2,
                })}{' '}
                CUP
              </Text>
              <View style={styles.moneyBottom}>
                <View style={styles.moneyStat}>
                  <Text style={styles.moneyStatLabel}>Entradas</Text>
                  <Text style={styles.moneyStatValue}>{money(monthIncomeTotal)}</Text>
                </View>
                <View style={styles.moneyDivider} />
                <View style={styles.moneyStat}>
                  <Text style={styles.moneyStatLabel}>Gastos</Text>
                  <Text style={styles.moneyStatValue}>{money(monthExpenseTotal)}</Text>
                </View>
                <View style={styles.moneyDivider} />
                <View style={styles.moneyStat}>
                  <Text style={styles.moneyStatLabel}>Fijos</Text>
                  <Text style={styles.moneyStatValue}>{money(fixedTotal)}</Text>
                </View>
              </View>
            </Pressable>

            <View style={styles.gridRow}>
              <Tile
                icon="clipboard-document-check"
                value={String(pendingTasks)}
                label="Tareas pendientes"
                caption={pendingTasks === 0 ? 'Todo al día' : 'por hacer'}
                color="#10B981"
                onPress={() => router.push('/tasks')}
              />
              <Tile
                icon="users"
                value={String(members.length)}
                label="Familia"
                caption={members.length === 1 ? 'miembro activo' : 'miembros activos'}
                color="#3B82F6"
                onPress={() => router.push('/family')}
              />
            </View>

            <View style={styles.activitiesCard}>
              <View style={styles.activitiesHeader}>
                <View style={styles.activitiesTitleRow}>
                  <HeroIcon name="wallet" size={17} color={Palette.text} strokeWidth={2} />
                  <Text style={styles.activitiesTitle}>Movimientos recientes</Text>
                </View>
                <View style={styles.activitiesCount}>
                  <Text style={styles.activitiesCountText}>{recent.length}</Text>
                </View>
              </View>

              {recent.length === 0 ? (
                <Text style={styles.emptyText}>Sin movimientos todavía.</Text>
              ) : (
                recent.map((movement) => {
                  const isIncome = movement.type === 'income';
                  return (
                    <View key={`${movement.type}-${movement.id}`} style={styles.activityRow}>
                      <View
                        style={[
                          styles.activityIcon,
                          { backgroundColor: isIncome ? '#10B9811F' : '#EF44441F' },
                        ]}>
                        <Ionicons
                          name={isIncome ? 'arrow-down' : 'arrow-up'}
                          size={16}
                          color={isIncome ? '#10B981' : '#EF4444'}
                        />
                      </View>
                      <View style={styles.activityText}>
                        <Text style={styles.activityTitle} numberOfLines={1}>
                          {movement.title}
                        </Text>
                        <Text style={styles.activityTag}>
                          {new Date(movement.date).toLocaleDateString('es-ES', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.activityAmount,
                          { color: isIncome ? '#10B981' : '#EF4444' },
                        ]}>
                        {isIncome ? '+' : '-'}
                        {money(movement.amount)}
                      </Text>
                    </View>
                  );
                })
              )}
            </View>

            <View style={styles.gridRow}>
              <Tile
                icon="wallet"
                value={String(accounts.length)}
                label="Cuentas"
                caption="activas"
                color="#8B5CF6"
                onPress={() => router.push('/expenses')}
              />
              <Tile
                icon="check-circle"
                value={String(completedTasks)}
                label="Completadas"
                caption="tareas"
                color="#F59E0B"
                onPress={() => router.push('/tasks')}
              />
            </View>
          </>
        )}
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
    padding: 20,
    paddingBottom: 36,
  },
  pressed: {
    opacity: 0.85,
  },
  loadingBox: {
    paddingVertical: 80,
    alignItems: 'center',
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 22,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 1.1,
    color: Palette.textMuted,
  },
  title: {
    fontSize: 27,
    fontWeight: '700',
    color: Palette.text,
    textTransform: 'capitalize',
  },
  subtitle: {
    fontSize: 13,
    color: Palette.textMuted,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#10B9811F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#10B981',
  },
  moneyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: 18,
    marginBottom: 12,
    ...cardShadow,
  },
  moneyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moneyIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#10B9811F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moneyLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: Palette.textMuted,
  },
  moneyValue: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -1,
    color: Palette.text,
    marginTop: 10,
  },
  moneyCup: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.textMuted,
    marginTop: 2,
  },
  moneyBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  moneyStat: {
    flex: 1,
    gap: 2,
  },
  moneyStatLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: Palette.textMuted,
  },
  moneyStatValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.text,
  },
  moneyDivider: {
    width: 1,
    height: 24,
    backgroundColor: Palette.border,
    marginHorizontal: 10,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  tile: {
    flex: 1,
    borderRadius: Radius.lg,
    backgroundColor: '#FFFFFF',
    padding: 14,
    ...cardShadow,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tileIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileValue: {
    fontSize: 23,
    fontWeight: '700',
    color: Palette.text,
    marginTop: 10,
  },
  tileLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.text,
  },
  tileCaption: {
    fontSize: 11,
    color: Palette.textMuted,
    marginTop: 2,
  },
  activitiesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: 16,
    marginBottom: 12,
    ...cardShadow,
  },
  activitiesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  activitiesTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  activitiesTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
  },
  activitiesCount: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Palette.field,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  activitiesCountText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Palette.textMuted,
  },
  emptyText: {
    fontSize: 12.5,
    color: Palette.textMuted,
    marginTop: 12,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  activityIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityText: {
    flex: 1,
    gap: 1,
  },
  activityTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Palette.text,
  },
  activityTag: {
    fontSize: 11.5,
    color: Palette.textMuted,
  },
  activityAmount: {
    fontSize: 13,
    fontWeight: '700',
  },
});
