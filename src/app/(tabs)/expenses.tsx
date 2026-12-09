import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DonutChart } from '@/components/donut-chart';
import { HeroIcon, isHeroIconName, type HeroIconName } from '@/components/hero-icon';
import { useToast } from '@/components/toast';
import { cardShadow, Palette, Radius } from '@/constants/theme';
import {
  createAccount,
  createCategory,
  createExpense,
  createFixedExpense,
  createIncome,
  deleteAccount,
  deleteCategory,
  deleteExpense,
  deleteFixedExpense,
  deleteIncome,
  getAllExpenses,
  getAccounts,
  getCategories,
  getFixedExpenses,
  getIncomes,
  monthRange,
  updateAccount,
  updateExpense,
  updateFixedExpense,
  updateIncome,
  updateUsdRate,
} from '@/lib/api';
import { money, parseAmount, todayISO } from '@/lib/format';
import type { Account, Expense, ExpenseCategory, FixedExpense, Income } from '@/lib/types';
import { isValidISODate } from '@/lib/validation';
import { useAuth } from '@/providers/auth-provider';

const ACCOUNT_ICONS: { name: HeroIconName; label: string }[] = [
  { name: 'wallet', label: 'Efectivo' },
  { name: 'home', label: 'Hogar' },
  { name: 'shopping-cart', label: 'Compras' },
  { name: 'heart', label: 'Salud' },
  { name: 'truck', label: 'Transporte' },
];

const ACCOUNT_COLORS = ['#B8E6D0', '#B7D9F5', '#F6DDB0', '#D8CBF5', '#F5C6D3', '#BFE8E3'];

const CATEGORY_COLORS = ['#4FB3A6', '#E8A33D', '#6C8BE0', '#D96C8A', '#8C7BD6', '#58A86B'];

const iconFor = (value: string | null | undefined): HeroIconName =>
  isHeroIconName(value) ? value : 'wallet';

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

const cup = (value: number) =>
  `${value.toLocaleString('es-ES', { maximumFractionDigits: 2 })} CUP`;

type Mode = 'accounts' | 'income' | 'fixed' | 'expense';

type EditingMovement =
  | { type: 'income'; item: Income }
  | { type: 'fixed'; item: FixedExpense }
  | { type: 'expense'; item: Expense };

const MODES: { key: Mode; label: string }[] = [
  { key: 'accounts', label: 'Cuentas' },
  { key: 'income', label: 'Entradas' },
  { key: 'fixed', label: 'Fijos' },
  { key: 'expense', label: 'Gastos' },
];

const monthLabel = (() => {
  const month = new Date().toLocaleDateString('es-ES', { month: 'long' });
  return month.charAt(0).toUpperCase() + month.slice(1);
})();

export default function FinanceScreen() {
  const { user, family, profile, refresh } = useAuth();
  const { showToast } = useToast();
  const familyId = user?.familyId ?? null;
  const isAdmin = profile?.role === 'admin';

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [fixedExpenses, setFixedExpenses] = useState<FixedExpense[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [loading, setLoading] = useState(!!familyId);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<Mode>('accounts');
  const [accountName, setAccountName] = useState('');
  const [accountAmount, setAccountAmount] = useState('');
  const [accountIcon, setAccountIcon] = useState<HeroIconName>('wallet');

  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editIcon, setEditIcon] = useState<HeroIconName>('wallet');

  const rate = Number(family?.usd_rate) > 0 ? Number(family?.usd_rate) : 1;
  const [rateInput, setRateInput] = useState<string | null>(null);
  const [savingRate, setSavingRate] = useState(false);

  const [incomeDescription, setIncomeDescription] = useState('');
  const [incomeAmount, setIncomeAmount] = useState('');
  const [incomeDate, setIncomeDate] = useState(todayISO());

  const [fixedName, setFixedName] = useState('');
  const [fixedAmount, setFixedAmount] = useState('');
  const [fixedDay, setFixedDay] = useState('1');

  const [expenseDescription, setExpenseDescription] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(todayISO());
  const [expenseCategoryId, setExpenseCategoryId] = useState<string | null>(null);

  const [editingMovement, setEditingMovement] = useState<EditingMovement | null>(null);
  const [movementDescription, setMovementDescription] = useState('');
  const [movementAmount, setMovementAmount] = useState('');
  const [movementDate, setMovementDate] = useState(todayISO());
  const [movementDay, setMovementDay] = useState('1');
  const [movementActive, setMovementActive] = useState(true);
  const [movementCategoryId, setMovementCategoryId] = useState<string | null>(null);
  const [movementAccountId, setMovementAccountId] = useState<string | null>(null);

  const [categoryOpen, setCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);

  const [accountId, setAccountId] = useState<string | null>(null);

  useEffect(() => {
    if (!familyId) return;

    let cancelled = false;

    (async () => {
      try {
        const [nextAccounts, nextIncomes, nextFixed, nextExpenses, nextCategories] =
          await Promise.all([
            getAccounts(familyId),
            getIncomes(familyId),
            getFixedExpenses(familyId),
            getAllExpenses(familyId),
            getCategories(familyId),
          ]);
        if (cancelled) return;
        setAccounts(nextAccounts);
        setIncomes(nextIncomes);
        setFixedExpenses(nextFixed);
        setExpenses(nextExpenses);
        setCategories(nextCategories);
        setAccountId((current) => current ?? nextAccounts[0]?.id ?? null);
        setError(null);
      } catch (loadError) {
        if (cancelled) return;
        setError(
          loadError instanceof Error ? loadError.message : 'No se pudieron cargar las finanzas.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [familyId]);

  const balances = useMemo(() => {
    const map = new Map<string, number>();

    for (const account of accounts) {
      map.set(account.id, Number(account.initial_amount) || 0);
    }

    for (const income of incomes) {
      if (!income.account_id) continue;
      map.set(income.account_id, (map.get(income.account_id) ?? 0) + Number(income.amount));
    }

    for (const expense of expenses) {
      if (!expense.account_id) continue;
      map.set(expense.account_id, (map.get(expense.account_id) ?? 0) - Number(expense.amount));
    }

    return map;
  }, [accounts, incomes, expenses]);

  const balanceOf = (account: Account) => balances.get(account.id) ?? 0;

  const totalBalance =
    accounts.reduce((sum, account) => sum + Number(account.initial_amount), 0) +
    incomes.reduce((sum, item) => sum + Number(item.amount), 0) -
    expenses.reduce((sum, item) => sum + Number(item.amount), 0);

  const { from, to } = monthRange();

  const monthIncomes = incomes.filter(
    (income) => income.received_at >= from && income.received_at <= to
  );
  const monthExpenses = expenses.filter(
    (expense) => expense.spent_at >= from && expense.spent_at <= to
  );

  const monthIncomeTotal = monthIncomes.reduce((sum, item) => sum + Number(item.amount), 0);
  const monthExpenseTotal = monthExpenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const fixedTotal = fixedExpenses
    .filter((item) => item.active)
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const donutData = accounts
    .map((account) => ({
      value: Math.max(balanceOf(account), 0),
      color: account.color || Palette.mintBright,
      icon: iconFor(account.icon),
    }))
    .filter((slice) => slice.value > 0);

  const accountsById = useMemo(() => {
    const map = new Map<string, Account>();
    for (const account of accounts) map.set(account.id, account);
    return map;
  }, [accounts]);

  const categoriesById = useMemo(() => {
    const map = new Map<string, ExpenseCategory>();
    for (const category of categories) map.set(category.id, category);
    return map;
  }, [categories]);

  const balancePool = (id: string | null) => (id ? (balances.get(id) ?? 0) : totalBalance);

  const handleAddAccount = async () => {
    const name = accountName.trim();
    const amount = parseAmount(accountAmount || '0');

    if (!name) {
      showToast('warning', 'Escribe un nombre para la cuenta.');
      return;
    }
    if (!Number.isFinite(amount) || amount < 0) {
      showToast('warning', 'Ingresa una cantidad inicial válida.');
      return;
    }
    if (!familyId || !user) return;

    setSubmitting(true);
    showToast('loading', 'Creando cuenta...');
    try {
      const account = await createAccount({
        familyId,
        userId: user.id,
        name,
        icon: accountIcon,
        color: ACCOUNT_COLORS[accounts.length % ACCOUNT_COLORS.length],
        initialAmount: amount,
      });
      setAccounts((previous) => [...previous, account]);
      setAccountId((current) => current ?? account.id);
      setAccountName('');
      setAccountAmount('');
      showToast('success', 'Cuenta creada.');
    } catch (addError) {
      showToast('error', addError instanceof Error ? addError.message : 'No se pudo crear la cuenta.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditAccount = (account: Account) => {
    setEditingAccount(account);
    setEditName(account.name);
    setEditAmount(String(Number(account.initial_amount)));
    setEditIcon(iconFor(account.icon));
  };

  const closeEditAccount = () => {
    setEditingAccount(null);
  };

  const handleSaveAccount = async () => {
    if (!editingAccount) return;

    const name = editName.trim();
    const amount = parseAmount(editAmount || '0');

    if (!name) {
      showToast('warning', 'Escribe un nombre para la cuenta.');
      return;
    }
    if (!Number.isFinite(amount) || amount < 0) {
      showToast('warning', 'Ingresa una cantidad inicial válida.');
      return;
    }

    const movementBalance =
      balanceOf(editingAccount) - Number(editingAccount.initial_amount);
    if (amount + movementBalance < 0) {
      showToast('warning', 'La cuenta quedaría en negativo con esa cantidad.');
      return;
    }

    setSubmitting(true);
    showToast('loading', 'Guardando cambios...');
    try {
      const updated = await updateAccount({
        accountId: editingAccount.id,
        name,
        icon: editIcon,
        initialAmount: amount,
      });
      setAccounts((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      closeEditAccount();
      showToast('success', 'Cuenta actualizada.');
    } catch (saveError) {
      showToast('error', saveError instanceof Error ? saveError.message : 'No se pudo actualizar.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddIncome = async () => {
    const description = incomeDescription.trim();
    const amount = parseAmount(incomeAmount);

    if (!description) {
      showToast('warning', 'Escribe una descripción para la entrada.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('warning', 'Ingresa un monto válido.');
      return;
    }
    const receivedAt = incomeDate.trim();
    if (!isValidISODate(receivedAt)) {
      showToast('warning', 'Usa una fecha válida con formato AAAA-MM-DD.');
      return;
    }
    if (!familyId || !user) return;

    setSubmitting(true);
    showToast('loading', 'Guardando entrada...');
    try {
      const income = await createIncome({
        familyId,
        userId: user.id,
        accountId,
        description,
        amount,
        receivedAt,
      });
      setIncomes((previous) => [income, ...previous]);
      setIncomeDescription('');
      setIncomeAmount('');
      setIncomeDate(todayISO());
      showToast('success', 'Entrada registrada.');
    } catch (addError) {
      showToast('error', addError instanceof Error ? addError.message : 'No se pudo guardar la entrada.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddFixed = async () => {
    const name = fixedName.trim();
    const amount = parseAmount(fixedAmount);
    const day = Number(fixedDay);

    if (!name) {
      showToast('warning', 'Escribe un nombre para el gasto fijo.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('warning', 'Ingresa un monto válido.');
      return;
    }
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      showToast('warning', 'El día debe estar entre 1 y 31.');
      return;
    }
    if (!familyId || !user) return;

    setSubmitting(true);
    showToast('loading', 'Guardando gasto fijo...');
    try {
      const fixed = await createFixedExpense({
        familyId,
        userId: user.id,
        accountId,
        name,
        amount,
        dayOfMonth: day,
      });
      setFixedExpenses((previous) => [...previous, fixed]);
      setFixedName('');
      setFixedAmount('');
      setFixedDay('1');
      showToast('success', 'Gasto fijo registrado.');
    } catch (addError) {
      showToast('error', addError instanceof Error ? addError.message : 'No se pudo guardar el gasto fijo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddExpense = async () => {
    const description = expenseDescription.trim();
    const amount = parseAmount(expenseAmount);

    if (!description) {
      showToast('warning', 'Escribe una descripción del gasto.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('warning', 'Ingresa un monto válido.');
      return;
    }
    const spentAt = expenseDate.trim();
    if (!isValidISODate(spentAt)) {
      showToast('warning', 'Usa una fecha válida con formato AAAA-MM-DD.');
      return;
    }

    const available = accountId ? (balances.get(accountId) ?? 0) : totalBalance;
    if (amount > available) {
      showToast('warning', 'El gasto supera el saldo disponible. No puede quedar en negativo.');
      return;
    }
    if (!familyId || !user) return;

    setSubmitting(true);
    showToast('loading', 'Guardando gasto...');
    try {
      const expense = await createExpense({
        familyId,
        userId: user.id,
        accountId,
        categoryId: expenseCategoryId,
        description,
        amount,
        spentAt,
      });
      setExpenses((previous) => [expense, ...previous]);
      setExpenseDescription('');
      setExpenseAmount('');
      setExpenseDate(todayISO());
      setExpenseCategoryId(null);
      showToast('success', 'Gasto registrado.');
    } catch (addError) {
      showToast('error', addError instanceof Error ? addError.message : 'No se pudo guardar el gasto.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditMovement = (movement: EditingMovement) => {
    setEditingMovement(movement);
    setMovementAccountId(movement.item.account_id);
    setMovementAmount(String(Number(movement.item.amount)));

    if (movement.type === 'income') {
      setMovementDescription(movement.item.description);
      setMovementDate(movement.item.received_at);
    } else if (movement.type === 'fixed') {
      setMovementDescription(movement.item.name);
      setMovementDay(String(movement.item.day_of_month));
      setMovementActive(movement.item.active);
    } else {
      setMovementDescription(movement.item.description);
      setMovementDate(movement.item.spent_at);
      setMovementCategoryId(movement.item.category_id);
    }
  };

  const closeEditMovement = () => {
    setEditingMovement(null);
  };

  const handleSaveMovement = async () => {
    if (!editingMovement) return;

    const description = movementDescription.trim();
    const amount = parseAmount(movementAmount);

    if (!description) {
      showToast('warning', 'Escribe una descripción.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('warning', 'Ingresa un monto válido.');
      return;
    }

    const oldAmount = Number(editingMovement.item.amount);
    const pool = balancePool(movementAccountId);

    if (editingMovement.type === 'income') {
      const date = movementDate.trim();
      if (!isValidISODate(date)) {
        showToast('warning', 'Usa una fecha válida con formato AAAA-MM-DD.');
        return;
      }

      if (movementAccountId === editingMovement.item.account_id) {
        if (pool + amount - oldAmount < 0) {
          showToast('warning', 'La cuenta quedaría en negativo con ese cambio.');
          return;
        }
      } else if (editingMovement.item.account_id) {
        const originPool = balancePool(editingMovement.item.account_id);
        if (originPool - oldAmount < 0) {
          showToast('warning', 'La cuenta de origen quedaría en negativo.');
          return;
        }
      }

      setSubmitting(true);
      showToast('loading', 'Guardando cambios...');
      try {
        const updated = await updateIncome({
          incomeId: editingMovement.item.id,
          accountId: movementAccountId,
          description,
          amount,
          receivedAt: date,
        });
        setIncomes((current) =>
          current.map((item) => (item.id === updated.id ? updated : item))
        );
        closeEditMovement();
        showToast('success', 'Entrada actualizada.');
      } catch (saveError) {
        showToast('error', saveError instanceof Error ? saveError.message : 'No se pudo actualizar.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (editingMovement.type === 'fixed') {
      const day = Number(movementDay);
      if (!Number.isInteger(day) || day < 1 || day > 31) {
        showToast('warning', 'El día debe estar entre 1 y 31.');
        return;
      }

      setSubmitting(true);
      showToast('loading', 'Guardando cambios...');
      try {
        const updated = await updateFixedExpense({
          fixedExpenseId: editingMovement.item.id,
          accountId: movementAccountId,
          name: description,
          amount,
          dayOfMonth: day,
          active: movementActive,
        });
        setFixedExpenses((current) =>
          current.map((item) => (item.id === updated.id ? updated : item))
        );
        closeEditMovement();
        showToast('success', 'Gasto fijo actualizado.');
      } catch (saveError) {
        showToast('error', saveError instanceof Error ? saveError.message : 'No se pudo actualizar.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const date = movementDate.trim();
    if (!isValidISODate(date)) {
      showToast('warning', 'Usa una fecha válida con formato AAAA-MM-DD.');
      return;
    }

    const sameAccount = movementAccountId === editingMovement.item.account_id;
    const projected = sameAccount
      ? pool + oldAmount - amount
      : movementAccountId === null
        ? totalBalance + oldAmount - amount
        : pool - amount;

    if (projected < 0) {
      showToast('warning', 'El gasto dejaría la cuenta en negativo.');
      return;
    }

    setSubmitting(true);
    showToast('loading', 'Guardando cambios...');
    try {
      const updated = await updateExpense({
        expenseId: editingMovement.item.id,
        accountId: movementAccountId,
        categoryId: movementCategoryId,
        description,
        amount,
        spentAt: date,
      });
      setExpenses((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      closeEditMovement();
      showToast('success', 'Gasto actualizado.');
    } catch (saveError) {
      showToast('error', saveError instanceof Error ? saveError.message : 'No se pudo actualizar.');
    } finally {
      setSubmitting(false);
    }
  };

  const categoryLabel = (id: string | null) => {
    if (!id) return null;
    return categoriesById.get(id)?.name ?? null;
  };

  const handleAddCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) {
      showToast('warning', 'Escribe un nombre para la categoría.');
      return;
    }
    if (name.length > 40) {
      showToast('warning', 'El nombre no puede superar 40 caracteres.');
      return;
    }
    if (!familyId) return;

    setSavingCategory(true);
    try {
      const category = await createCategory({
        familyId,
        name,
        icon: 'pricetag',
        color: CATEGORY_COLORS[categories.length % CATEGORY_COLORS.length],
      });
      setCategories((current) => [...current, category]);
      setNewCategoryName('');
      showToast('success', 'Categoría creada.');
    } catch (categoryError) {
      showToast(
        'error',
        categoryError instanceof Error ? categoryError.message : 'No se pudo crear la categoría.'
      );
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = (category: ExpenseCategory) => {
    confirmDelete(
      'Eliminar categoría',
      `¿Eliminar "${category.name}"? Los gastos quedarán sin categoría.`,
      async () => {
        await deleteCategory(category.id);
        setCategories((current) => current.filter((item) => item.id !== category.id));
        setExpenseCategoryId((current) => (current === category.id ? null : current));
        setMovementCategoryId((current) => (current === category.id ? null : current));
      },
      'Categoría eliminada.'
    );
  };

  const handleSaveRate = async () => {
    const value = parseAmount(rateInput ?? String(rate));

    if (!Number.isFinite(value) || value <= 0) {
      showToast('warning', 'Ingresa una tasa de cambio válida.');
      return;
    }

    setSavingRate(true);
    showToast('loading', 'Guardando tasa...');
    try {
      await updateUsdRate(value);
      setRateInput(String(value));
      await refresh();
      showToast('success', 'Tasa de cambio actualizada.');
    } catch (saveError) {
      showToast('error', saveError instanceof Error ? saveError.message : 'No se pudo guardar la tasa.');
    } finally {
      setSavingRate(false);
    }
  };

  const confirmDelete = (
    title: string,
    message: string,
    action: () => Promise<void>,
    successMessage: string
  ) => {
    Alert.alert(title, message, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            showToast('loading', 'Eliminando...');
            try {
              await action();
              showToast('success', successMessage);
            } catch (deleteError) {
              showToast(
                'error',
                deleteError instanceof Error ? deleteError.message : 'No se pudo eliminar.'
              );
            }
          })();
        },
      },
    ]);
  };

  const handleDeleteAccount = (account: Account) => {
    confirmDelete(
      'Eliminar cuenta',
      `¿Eliminar "${account.name}"? Sus movimientos quedarán sin cuenta.`,
      async () => {
        await deleteAccount(account.id);
        setAccounts((current) => current.filter((item) => item.id !== account.id));
        setAccountId((current) => (current === account.id ? null : current));
        setIncomes((current) =>
          current.map((item) =>
            item.account_id === account.id ? { ...item, account_id: null } : item
          )
        );
        setExpenses((current) =>
          current.map((item) =>
            item.account_id === account.id ? { ...item, account_id: null } : item
          )
        );
        setFixedExpenses((current) =>
          current.map((item) =>
            item.account_id === account.id ? { ...item, account_id: null } : item
          )
        );
      },
      'Cuenta eliminada.'
    );
  };

  const accountLabel = (id: string | null) => {
    if (!id) return 'Sin cuenta';
    return accountsById.get(id)?.name ?? 'Sin cuenta';
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>FINANZAS</Text>
        <Text style={styles.title}>Finanzas</Text>
        <Text style={styles.subtitle}>Cuentas, entradas y gastos de tu familia.</Text>

        {error ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={15} color={Palette.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>SALDO TOTAL</Text>
          <Text style={styles.summaryValue}>{money(totalBalance)}</Text>
          <Text style={styles.summaryCup}>≈ {cup(totalBalance * rate)}</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryStat}>
              <Text style={[styles.summaryStatLabel, { color: '#10B981' }]}>Entradas</Text>
              <Text style={styles.summaryStatValue}>{money(monthIncomeTotal)}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryStat}>
              <Text style={[styles.summaryStatLabel, { color: '#F59E0B' }]}>Fijos</Text>
              <Text style={styles.summaryStatValue}>{money(fixedTotal)}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryStat}>
              <Text style={[styles.summaryStatLabel, { color: '#EF4444' }]}>Gastos</Text>
              <Text style={styles.summaryStatValue}>{money(monthExpenseTotal)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.rateCard}>
          <View style={styles.rateHeader}>
            <Text style={styles.rateLabel}>TASA DEL DÓLAR</Text>
            <Text style={styles.rateHint}>1 USD = {rate} CUP</Text>
          </View>
          <View style={styles.rateRow}>
            <TextInput
              value={rateInput ?? String(rate)}
              onChangeText={setRateInput}
              placeholder="CUP por USD"
              placeholderTextColor={Palette.placeholder}
              keyboardType="decimal-pad"
              style={[styles.input, styles.flex]}
            />
            <Pressable
              onPress={handleSaveRate}
              disabled={savingRate}
              style={({ pressed }) => [styles.rateButton, pressed && styles.pressed]}>
              {savingRate ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.rateButtonText}>Guardar</Text>
              )}
            </Pressable>
          </View>
        </View>

        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.chartLabel}>DISTRIBUCIÓN</Text>
              <Text style={styles.chartHint}>{monthLabel}</Text>
            </View>
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>
                {accounts.length} {accounts.length === 1 ? 'cuenta' : 'cuentas'}
              </Text>
            </View>
          </View>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator color="#10B981" />
            </View>
          ) : accounts.length === 0 || donutData.length === 0 ? (
            <Text style={styles.emptyText}>
              Crea una cuenta con su cantidad inicial para ver el gráfico.
            </Text>
          ) : (
            <>
              <View style={styles.donutWrap}>
                <DonutChart data={donutData} />
                <View style={styles.donutCenter} pointerEvents="none">
                  <Text style={styles.donutValue}>{money(totalBalance)}</Text>
                  <Text style={styles.donutCaption}>saldo total</Text>
                </View>
              </View>

              <View style={styles.legend}>
                {accounts.map((account) => (
                  <View key={account.id} style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: account.color }]} />
                    <Text style={styles.legendLabel} numberOfLines={1}>
                      {account.name}
                    </Text>
                    <Text style={styles.legendValue}>{money(balanceOf(account))}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>

        <View style={styles.segments}>
          {MODES.map((item) => {
            const active = mode === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setMode(item.key)}
                style={[styles.segment, active && styles.segmentActive]}>
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.formCard}>
          {mode === 'accounts' ? (
            <>
              <Text style={styles.formTitle}>Nueva cuenta</Text>
              <TextInput
                value={accountName}
                onChangeText={setAccountName}
                placeholder="Nombre de la cuenta"
                placeholderTextColor={Palette.placeholder}
                style={styles.input}
              />
              <TextInput
                value={accountAmount}
                onChangeText={setAccountAmount}
                placeholder="Cantidad inicial"
                placeholderTextColor={Palette.placeholder}
                keyboardType="decimal-pad"
                style={styles.input}
              />
              <Text style={styles.pickerLabel}>Ícono</Text>
              <View style={styles.iconRow}>
                {ACCOUNT_ICONS.map((item) => {
                  const active = accountIcon === item.name;
                  return (
                    <Pressable
                      key={item.name}
                      onPress={() => setAccountIcon(item.name)}
                      accessibilityLabel={item.label}
                      style={[styles.iconOption, active && styles.iconOptionActive]}>
                      <HeroIcon
                        name={item.name}
                        size={19}
                        color={active ? '#FFFFFF' : Palette.textMuted}
                        strokeWidth={2}
                      />
                    </Pressable>
                  );
                })}
              </View>
              <Pressable
                onPress={handleAddAccount}
                disabled={submitting}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.primaryButtonText}>Crear cuenta</Text>
                )}
              </Pressable>
            </>
          ) : null}

          {mode === 'income' ? (
            <>
              <Text style={styles.formTitle}>Nueva entrada</Text>
              <TextInput
                value={incomeDescription}
                onChangeText={setIncomeDescription}
                placeholder="Descripción (ej. Sueldo)"
                placeholderTextColor={Palette.placeholder}
                style={styles.input}
              />
              <View style={styles.formRow}>
                <TextInput
                  value={incomeAmount}
                  onChangeText={setIncomeAmount}
                  placeholder="Monto"
                  placeholderTextColor={Palette.placeholder}
                  keyboardType="decimal-pad"
                  style={[styles.input, styles.flex]}
                />
                <TextInput
                  value={incomeDate}
                  onChangeText={setIncomeDate}
                  placeholder="AAAA-MM-DD"
                  placeholderTextColor={Palette.placeholder}
                  style={[styles.input, styles.dateInput]}
                />
              </View>
              {accounts.length > 0 ? (
                <AccountPicker
                  accounts={accounts}
                  selected={accountId}
                  onSelect={setAccountId}
                />
              ) : null}
              <Pressable
                onPress={handleAddIncome}
                disabled={submitting}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.primaryButtonText}>Agregar entrada</Text>
                )}
              </Pressable>
            </>
          ) : null}

          {mode === 'fixed' ? (
            <>
              <Text style={styles.formTitle}>Nuevo gasto fijo</Text>
              <TextInput
                value={fixedName}
                onChangeText={setFixedName}
                placeholder="Nombre (ej. Alquiler)"
                placeholderTextColor={Palette.placeholder}
                style={styles.input}
              />
              <View style={styles.formRow}>
                <TextInput
                  value={fixedAmount}
                  onChangeText={setFixedAmount}
                  placeholder="Monto"
                  placeholderTextColor={Palette.placeholder}
                  keyboardType="decimal-pad"
                  style={[styles.input, styles.flex]}
                />
                <TextInput
                  value={fixedDay}
                  onChangeText={setFixedDay}
                  placeholder="Día"
                  placeholderTextColor={Palette.placeholder}
                  keyboardType="number-pad"
                  style={[styles.input, styles.dayInput]}
                />
              </View>
              {accounts.length > 0 ? (
                <AccountPicker
                  accounts={accounts}
                  selected={accountId}
                  onSelect={setAccountId}
                />
              ) : null}
              <Pressable
                onPress={handleAddFixed}
                disabled={submitting}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.primaryButtonText}>Agregar gasto fijo</Text>
                )}
              </Pressable>
            </>
          ) : null}

          {mode === 'expense' ? (
            <>
              <Text style={styles.formTitle}>Nuevo gasto</Text>
              <TextInput
                value={expenseDescription}
                onChangeText={setExpenseDescription}
                placeholder="Descripción (ej. Supermercado)"
                placeholderTextColor={Palette.placeholder}
                style={styles.input}
              />
              <View style={styles.formRow}>
                <TextInput
                  value={expenseAmount}
                  onChangeText={setExpenseAmount}
                  placeholder="Monto"
                  placeholderTextColor={Palette.placeholder}
                  keyboardType="decimal-pad"
                  style={[styles.input, styles.flex]}
                />
                <TextInput
                  value={expenseDate}
                  onChangeText={setExpenseDate}
                  placeholder="AAAA-MM-DD"
                  placeholderTextColor={Palette.placeholder}
                  style={[styles.input, styles.dateInput]}
                />
              </View>
              {accounts.length > 0 ? (
                <AccountPicker
                  accounts={accounts}
                  selected={accountId}
                  onSelect={setAccountId}
                />
              ) : null}
              {categories.length > 0 ? (
                <CategoryPicker
                  categories={categories}
                  selected={expenseCategoryId}
                  onSelect={setExpenseCategoryId}
                />
              ) : null}
              {isAdmin ? (
                <Pressable
                  onPress={() => setCategoryOpen(true)}
                  style={({ pressed }) => [styles.linkButton, pressed && styles.pressed]}>
                  <Ionicons name="pricetags-outline" size={15} color={Palette.textMuted} />
                  <Text style={styles.linkButtonText}>Administrar categorías</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={handleAddExpense}
                disabled={submitting}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.primaryButtonText}>Agregar gasto</Text>
                )}
              </Pressable>
            </>
          ) : null}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {mode === 'accounts'
              ? 'Cuentas'
              : mode === 'income'
                ? 'Entradas'
                : mode === 'fixed'
                  ? 'Gastos fijos'
                  : 'Gastos'}
          </Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>
              {mode === 'accounts'
                ? accounts.length
                : mode === 'income'
                  ? incomes.length
                  : mode === 'fixed'
                    ? fixedExpenses.length
                    : expenses.length}
            </Text>
          </View>
        </View>

        <View style={styles.listCard}>
          {mode === 'accounts' ? (
            accounts.length === 0 ? (
              <Text style={styles.emptyText}>Todavía no tienes cuentas.</Text>
            ) : (
              accounts.map((account, index) => (
                <View key={account.id} style={[styles.row, index > 0 && styles.rowBorder]}>
                  <View style={[styles.rowIcon, { backgroundColor: `${account.color}22` }]}>
                    <HeroIcon
                      name={iconFor(account.icon)}
                      size={17}
                      color={Palette.text}
                      strokeWidth={2}
                    />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle}>{account.name}</Text>
                    <Text style={styles.rowMeta}>
                      Inicial {money(Number(account.initial_amount))}
                    </Text>
                  </View>
                  <Text style={styles.rowAmount}>{money(balanceOf(account))}</Text>
                  <Pressable onPress={() => openEditAccount(account)} hitSlop={8}>
                    <Ionicons name="create-outline" size={17} color={Palette.textMuted} />
                  </Pressable>
                  <Pressable onPress={() => handleDeleteAccount(account)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={16} color={Palette.textMuted} />
                  </Pressable>
                </View>
              ))
            )
          ) : null}

          {mode === 'income' ? (
            incomes.length === 0 ? (
              <Text style={styles.emptyText}>Todavía no hay entradas.</Text>
            ) : (
              incomes.map((income, index) => (
                <View key={income.id} style={[styles.row, index > 0 && styles.rowBorder]}>
                  <View style={[styles.rowIcon, { backgroundColor: '#10B98122' }]}>
                    <Ionicons name="arrow-down" size={17} color="#10B981" />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle}>{income.description}</Text>
                    <Text style={styles.rowMeta}>
                      {formatDate(income.received_at)} · {accountLabel(income.account_id)}
                    </Text>
                  </View>
                  <Text style={[styles.rowAmount, { color: '#10B981' }]}>
                    {money(Number(income.amount))}
                  </Text>
                  <Pressable
                    hitSlop={8}
                    onPress={() => openEditMovement({ type: 'income', item: income })}>
                    <Ionicons name="create-outline" size={16} color={Palette.textMuted} />
                  </Pressable>
                  <Pressable
                    hitSlop={8}
                    onPress={() => {
                      const available = income.account_id
                        ? (balances.get(income.account_id) ?? 0)
                        : totalBalance;
                      if (available - Number(income.amount) < 0) {
                        showToast(
                          'warning',
                          'No puedes eliminar esta entrada: el saldo quedaría en negativo.'
                        );
                        return;
                      }
                      confirmDelete(
                        'Eliminar entrada',
                        `¿Eliminar "${income.description}"?`,
                        async () => {
                          await deleteIncome(income.id);
                          setIncomes((current) => current.filter((item) => item.id !== income.id));
                        },
                        'Entrada eliminada.'
                      );
                    }}>
                    <Ionicons name="trash-outline" size={16} color={Palette.textMuted} />
                  </Pressable>
                </View>
              ))
            )
          ) : null}

          {mode === 'fixed' ? (
            fixedExpenses.length === 0 ? (
              <Text style={styles.emptyText}>Todavía no hay gastos fijos.</Text>
            ) : (
              fixedExpenses.map((fixed, index) => (
                <View key={fixed.id} style={[styles.row, index > 0 && styles.rowBorder]}>
                  <View style={[styles.rowIcon, { backgroundColor: '#F59E0B22' }]}>
                    <Ionicons name="calendar-outline" size={17} color="#F59E0B" />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle}>{fixed.name}</Text>
                    <Text style={styles.rowMeta}>
                      Día {fixed.day_of_month} · {accountLabel(fixed.account_id)}
                      {fixed.active ? '' : ' · Inactivo'}
                    </Text>
                  </View>
                  <Text style={styles.rowAmount}>{money(Number(fixed.amount))}</Text>
                  <Pressable
                    hitSlop={8}
                    onPress={() => openEditMovement({ type: 'fixed', item: fixed })}>
                    <Ionicons name="create-outline" size={16} color={Palette.textMuted} />
                  </Pressable>
                  <Pressable
                    hitSlop={8}
                    onPress={() =>
                      confirmDelete(
                        'Eliminar gasto fijo',
                        `¿Eliminar "${fixed.name}"?`,
                        async () => {
                          await deleteFixedExpense(fixed.id);
                          setFixedExpenses((current) =>
                            current.filter((item) => item.id !== fixed.id)
                          );
                        },
                        'Gasto fijo eliminado.'
                      )
                    }>
                    <Ionicons name="trash-outline" size={16} color={Palette.textMuted} />
                  </Pressable>
                </View>
              ))
            )
          ) : null}

          {mode === 'expense' ? (
            expenses.length === 0 ? (
              <Text style={styles.emptyText}>Todavía no hay gastos.</Text>
            ) : (
              expenses.map((expense, index) => (
                <View key={expense.id} style={[styles.row, index > 0 && styles.rowBorder]}>
                  <View style={[styles.rowIcon, { backgroundColor: '#EF444422' }]}>
                    <Ionicons name="arrow-up" size={17} color="#EF4444" />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle}>{expense.description}</Text>
                    <Text style={styles.rowMeta}>
                      {formatDate(expense.spent_at)} · {accountLabel(expense.account_id)}
                      {categoryLabel(expense.category_id)
                        ? ` · ${categoryLabel(expense.category_id)}`
                        : ''}
                    </Text>
                  </View>
                  <Text style={[styles.rowAmount, { color: '#EF4444' }]}>
                    {money(Number(expense.amount))}
                  </Text>
                  <Pressable
                    hitSlop={8}
                    onPress={() => openEditMovement({ type: 'expense', item: expense })}>
                    <Ionicons name="create-outline" size={16} color={Palette.textMuted} />
                  </Pressable>
                  <Pressable
                    hitSlop={8}
                    onPress={() =>
                      confirmDelete(
                        'Eliminar gasto',
                        `¿Eliminar "${expense.description}"?`,
                        async () => {
                          await deleteExpense(expense.id);
                          setExpenses((current) =>
                            current.filter((item) => item.id !== expense.id)
                          );
                        },
                        'Gasto eliminado.'
                      )
                    }>
                    <Ionicons name="trash-outline" size={16} color={Palette.textMuted} />
                  </Pressable>
                </View>
              ))
            )
          ) : null}
        </View>
      </ScrollView>

      <Modal
        visible={!!editingAccount}
        transparent
        animationType="fade"
        onRequestClose={closeEditAccount}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Editar cuenta</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder="Nombre de la cuenta"
              placeholderTextColor={Palette.placeholder}
              style={styles.input}
            />
            <TextInput
              value={editAmount}
              onChangeText={setEditAmount}
              placeholder="Cantidad inicial"
              placeholderTextColor={Palette.placeholder}
              keyboardType="decimal-pad"
              style={styles.input}
            />
            <Text style={styles.pickerLabel}>Ícono</Text>
            <View style={styles.iconRow}>
              {ACCOUNT_ICONS.map((item) => {
                const active = editIcon === item.name;
                return (
                  <Pressable
                    key={item.name}
                    onPress={() => setEditIcon(item.name)}
                    accessibilityLabel={item.label}
                    style={[styles.iconOption, active && styles.iconOptionActive]}>
                    <HeroIcon
                      name={item.name}
                      size={19}
                      color={active ? '#FFFFFF' : Palette.textMuted}
                      strokeWidth={2}
                    />
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.modalActions}>
              <Pressable
                onPress={closeEditAccount}
                style={({ pressed }) => [styles.modalCancel, pressed && styles.pressed]}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveAccount}
                disabled={submitting}
                style={({ pressed }) => [styles.modalSave, pressed && styles.pressed]}>
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.primaryButtonText}>Guardar</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!editingMovement}
        transparent
        animationType="fade"
        onRequestClose={closeEditMovement}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingMovement?.type === 'income'
                ? 'Editar entrada'
                : editingMovement?.type === 'fixed'
                  ? 'Editar gasto fijo'
                  : 'Editar gasto'}
            </Text>
            <TextInput
              value={movementDescription}
              onChangeText={setMovementDescription}
              placeholder={
                editingMovement?.type === 'fixed' ? 'Nombre del gasto fijo' : 'Descripción'
              }
              placeholderTextColor={Palette.placeholder}
              style={styles.input}
            />
            <View style={styles.formRow}>
              <TextInput
                value={movementAmount}
                onChangeText={setMovementAmount}
                placeholder="Monto"
                placeholderTextColor={Palette.placeholder}
                keyboardType="decimal-pad"
                style={[styles.input, styles.flex]}
              />
              {editingMovement?.type === 'fixed' ? (
                <TextInput
                  value={movementDay}
                  onChangeText={setMovementDay}
                  placeholder="Día"
                  placeholderTextColor={Palette.placeholder}
                  keyboardType="number-pad"
                  style={[styles.input, styles.dayInput]}
                />
              ) : (
                <TextInput
                  value={movementDate}
                  onChangeText={setMovementDate}
                  placeholder="AAAA-MM-DD"
                  placeholderTextColor={Palette.placeholder}
                  style={[styles.input, styles.dateInput]}
                />
              )}
            </View>

            {accounts.length > 0 ? (
              <AccountPicker
                accounts={accounts}
                selected={movementAccountId}
                onSelect={setMovementAccountId}
              />
            ) : null}

            {editingMovement?.type === 'expense' && categories.length > 0 ? (
              <CategoryPicker
                categories={categories}
                selected={movementCategoryId}
                onSelect={setMovementCategoryId}
              />
            ) : null}

            {editingMovement?.type === 'fixed' ? (
              <Pressable
                onPress={() => setMovementActive((current) => !current)}
                style={styles.toggleRow}>
                <View style={[styles.toggle, movementActive && styles.toggleActive]}>
                  <View style={[styles.toggleKnob, movementActive && styles.toggleKnobActive]} />
                </View>
                <Text style={styles.toggleLabel}>
                  {movementActive ? 'Gasto fijo activo' : 'Gasto fijo inactivo'}
                </Text>
              </Pressable>
            ) : null}

            <View style={styles.modalActions}>
              <Pressable
                onPress={closeEditMovement}
                style={({ pressed }) => [styles.modalCancel, pressed && styles.pressed]}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveMovement}
                disabled={submitting}
                style={({ pressed }) => [styles.modalSave, pressed && styles.pressed]}>
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.primaryButtonText}>Guardar</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={categoryOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCategoryOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Categorías de gasto</Text>
            <View style={styles.formRow}>
              <TextInput
                value={newCategoryName}
                onChangeText={setNewCategoryName}
                placeholder="Nueva categoría"
                placeholderTextColor={Palette.placeholder}
                style={[styles.input, styles.flex]}
                maxLength={40}
              />
              <Pressable
                onPress={handleAddCategory}
                disabled={savingCategory}
                style={({ pressed }) => [styles.rateButton, pressed && styles.pressed]}>
                {savingCategory ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.rateButtonText}>Añadir</Text>
                )}
              </Pressable>
            </View>

            <ScrollView style={styles.categoryList} showsVerticalScrollIndicator={false}>
              {categories.length === 0 ? (
                <Text style={styles.emptyText}>Todavía no hay categorías.</Text>
              ) : (
                categories.map((category) => (
                  <View key={category.id} style={styles.categoryRow}>
                    <View
                      style={[
                        styles.chipDot,
                        { backgroundColor: category.color ?? Palette.mintBright },
                      ]}
                    />
                    <Text style={styles.categoryName}>{category.name}</Text>
                    <Pressable hitSlop={8} onPress={() => handleDeleteCategory(category)}>
                      <Ionicons name="trash-outline" size={16} color={Palette.textMuted} />
                    </Pressable>
                  </View>
                ))
              )}
            </ScrollView>

            <Pressable
              onPress={() => setCategoryOpen(false)}
              style={({ pressed }) => [styles.modalCancel, pressed && styles.pressed]}>
              <Text style={styles.modalCancelText}>Cerrar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

type AccountPickerProps = {
  accounts: Account[];
  selected: string | null;
  onSelect: (id: string | null) => void;
};

function AccountPicker({ accounts, selected, onSelect }: AccountPickerProps) {
  return (
    <View>
      <Text style={styles.pickerLabel}>Cuenta</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Pressable
          onPress={() => onSelect(null)}
          style={[styles.chip, selected === null && styles.chipActive]}>
          <Text style={[styles.chipText, selected === null && styles.chipTextActive]}>
            Sin cuenta
          </Text>
        </Pressable>
        {accounts.map((account) => {
          const active = selected === account.id;
          return (
            <Pressable
              key={account.id}
              onPress={() => onSelect(account.id)}
              style={[styles.chip, active && styles.chipActive]}>
              <View style={[styles.chipDot, { backgroundColor: account.color }]} />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{account.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

type CategoryPickerProps = {
  categories: ExpenseCategory[];
  selected: string | null;
  onSelect: (id: string | null) => void;
};

function CategoryPicker({ categories, selected, onSelect }: CategoryPickerProps) {
  return (
    <View>
      <Text style={styles.pickerLabel}>Categoría</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Pressable
          onPress={() => onSelect(null)}
          style={[styles.chip, selected === null && styles.chipActive]}>
          <Text style={[styles.chipText, selected === null && styles.chipTextActive]}>
            Sin categoría
          </Text>
        </Pressable>
        {categories.map((category) => {
          const active = selected === category.id;
          return (
            <Pressable
              key={category.id}
              onPress={() => onSelect(category.id)}
              style={[styles.chip, active && styles.chipActive]}>
              <View
                style={[styles.chipDot, { backgroundColor: category.color ?? Palette.mintBright }]}
              />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {category.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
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
    paddingBottom: 40,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: Palette.textMuted,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: Palette.text,
    marginTop: 4,
  },
  subtitle: {
    fontSize: 13.5,
    color: Palette.textMuted,
    marginTop: 6,
    marginBottom: 20,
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
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: 18,
    ...cardShadow,
  },
  summaryLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1,
    color: Palette.textMuted,
  },
  summaryValue: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -1,
    color: Palette.text,
    marginTop: 4,
  },
  summaryCup: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.textMuted,
    marginTop: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  summaryStat: {
    flex: 1,
    gap: 2,
  },
  summaryStatLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  summaryStatValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Palette.text,
  },
  summaryDivider: {
    width: 1,
    height: 26,
    backgroundColor: Palette.border,
    marginHorizontal: 10,
  },
  rateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: 16,
    marginTop: 14,
    gap: 10,
    ...cardShadow,
  },
  rateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rateLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1,
    color: Palette.textMuted,
  },
  rateHint: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rateButton: {
    height: 48,
    paddingHorizontal: 18,
    borderRadius: Radius.md,
    backgroundColor: '#18181B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateButtonText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: 18,
    marginTop: 14,
    ...cardShadow,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chartLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1,
    color: Palette.textMuted,
  },
  chartHint: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.text,
    marginTop: 3,
  },
  countPill: {
    backgroundColor: Palette.field,
    borderRadius: Radius.pill,
    paddingVertical: 6,
    paddingHorizontal: 11,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  donutWrap: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  donutValue: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: Palette.text,
  },
  donutCaption: {
    fontSize: 10.5,
    color: Palette.textMuted,
    marginTop: 1,
  },
  legend: {
    marginTop: 16,
    gap: 9,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendLabel: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    color: Palette.text,
  },
  legendValue: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.textMuted,
  },
  loadingBox: {
    paddingVertical: 36,
    alignItems: 'center',
  },
  segments: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.pill,
    padding: 4,
    marginTop: 16,
    ...cardShadow,
  },
  segment: {
    flex: 1,
    height: 36,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: '#18181B',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: 16,
    marginTop: 14,
    gap: 10,
    ...cardShadow,
  },
  formTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
  },
  input: {
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Palette.field,
    paddingHorizontal: 14,
    fontSize: 14.5,
    color: Palette.text,
  },
  formRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
  dayInput: {
    width: 90,
  },
  dateInput: {
    width: 130,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  toggle: {
    width: 44,
    height: 26,
    borderRadius: 13,
    padding: 3,
    backgroundColor: Palette.border,
  },
  toggleActive: {
    backgroundColor: '#10B981',
  },
  toggleKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  toggleKnobActive: {
    alignSelf: 'flex-end',
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: Palette.text,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  linkButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  categoryList: {
    maxHeight: 220,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  categoryName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: Palette.text,
  },
  pickerLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: Palette.textMuted,
    marginTop: 2,
  },
  iconRow: {
    flexDirection: 'row',
    gap: 9,
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Palette.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOptionActive: {
    backgroundColor: '#18181B',
  },
  chips: {
    gap: 8,
    paddingTop: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    backgroundColor: Palette.field,
  },
  chipActive: {
    backgroundColor: '#18181B',
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '500',
    color: Palette.textMuted,
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  primaryButton: {
    height: 48,
    marginTop: 4,
    borderRadius: Radius.md,
    backgroundColor: '#18181B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.85,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.text,
  },
  countBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Palette.field,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  countText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Palette.textMuted,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    paddingHorizontal: 16,
    ...cardShadow,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 13,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.text,
  },
  rowMeta: {
    fontSize: 11.5,
    color: Palette.textMuted,
  },
  rowAmount: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Palette.text,
  },
  emptyText: {
    fontSize: 13,
    color: Palette.textMuted,
    textAlign: 'center',
    paddingVertical: 22,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: 20,
    gap: 10,
    ...cardShadow,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.text,
    marginBottom: 2,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  modalCancel: {
    flex: 1,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Palette.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  modalSave: {
    flex: 1,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: '#18181B',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
