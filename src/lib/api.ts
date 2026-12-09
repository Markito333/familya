import { supabase } from '@/lib/supabase';
import type {
  Account,
  CalendarEvent,
  Contact,
  Expense,
  ExpenseCategory,
  FixedExpense,
  HealthKind,
  HealthRecord,
  Income,
  Note,
  Profile,
  Recipe,
  Role,
  ShoppingItem,
  Task,
  TaskStatus,
  Trip,
} from '@/lib/types';

const fail = (message: string): never => {
  throw new Error(message);
};

// ---------------------------------------------------------------------------
// Miembros
// ---------------------------------------------------------------------------

export async function getMembers(familyId: string): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('family_id', familyId)
    .order('display_name', { ascending: true });

  if (error) fail(error.message);
  return (data ?? []) as Profile[];
}

export async function updateDisplayName(profileId: string, displayName: string) {
  const value = displayName.trim();
  if (!value) fail('El nombre no puede estar vacío');

  const { error } = await supabase
    .from('profiles')
    .update({ display_name: value })
    .eq('id', profileId);

  if (error) fail(error.message);
}

export async function updateMemberRole(profileId: string, role: Role) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', profileId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Profile;
}

export async function updateFamilyName(familyId: string, name: string) {
  const value = name.trim();
  if (!value) fail('El nombre de la familia no puede estar vacío');

  const { error } = await supabase
    .from('families')
    .update({ name: value })
    .eq('id', familyId);

  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Cuentas
// ---------------------------------------------------------------------------

export async function getAccounts(familyId: string): Promise<Account[]> {
  const { data, error } = await supabase
    .from('accounts')
    .select('*')
    .eq('family_id', familyId)
    .order('created_at', { ascending: true });

  if (error) fail(error.message);
  return (data ?? []) as Account[];
}

export async function createAccount(input: {
  familyId: string;
  userId: string;
  name: string;
  icon: string;
  color: string;
  initialAmount: number;
}) {
  const { data, error } = await supabase
    .from('accounts')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      name: input.name,
      icon: input.icon,
      color: input.color,
      initial_amount: input.initialAmount,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Account;
}

export async function updateAccount(input: {
  accountId: string;
  name: string;
  icon: string;
  initialAmount: number;
}) {
  const { data, error } = await supabase
    .from('accounts')
    .update({
      name: input.name,
      icon: input.icon,
      initial_amount: input.initialAmount,
    })
    .eq('id', input.accountId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Account;
}

export async function deleteAccount(accountId: string) {
  const { error } = await supabase.from('accounts').delete().eq('id', accountId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Categorías de gasto
// ---------------------------------------------------------------------------

export async function getCategories(familyId: string): Promise<ExpenseCategory[]> {
  const { data, error } = await supabase
    .from('expense_categories')
    .select('*')
    .eq('family_id', familyId)
    .order('created_at', { ascending: true });

  if (error) fail(error.message);
  return (data ?? []) as ExpenseCategory[];
}

export async function createCategory(input: {
  familyId: string;
  name: string;
  icon: string;
  color: string;
}) {
  const { data, error } = await supabase
    .from('expense_categories')
    .insert({
      family_id: input.familyId,
      name: input.name,
      icon: input.icon,
      color: input.color,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as ExpenseCategory;
}

export async function updateCategory(input: {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
}) {
  const { data, error } = await supabase
    .from('expense_categories')
    .update({
      name: input.name.trim(),
      icon: input.icon,
      color: input.color,
    })
    .eq('id', input.categoryId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as ExpenseCategory;
}

export async function deleteCategory(categoryId: string) {
  const { error } = await supabase.from('expense_categories').delete().eq('id', categoryId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Tareas
// ---------------------------------------------------------------------------

export async function getTasks(familyId: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('family_id', familyId)
    .order('created_at', { ascending: false });

  if (error) fail(error.message);
  return (data ?? []) as Task[];
}

export async function createTask(input: {
  familyId: string;
  userId: string;
  title: string;
  description?: string | null;
  assigneeId?: string | null;
  dueDate?: string | null;
}) {
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      title: input.title,
      description: input.description ?? null,
      assignee_id: input.assigneeId ?? null,
      due_date: input.dueDate ?? null,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Task;
}

export async function updateTask(input: {
  taskId: string;
  title: string;
  description?: string | null;
  assigneeId?: string | null;
  dueDate?: string | null;
}) {
  const { data, error } = await supabase
    .from('tasks')
    .update({
      title: input.title,
      description: input.description ?? null,
      assignee_id: input.assigneeId ?? null,
      due_date: input.dueDate ?? null,
    })
    .eq('id', input.taskId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Task;
}

export async function setTaskStatus(taskId: string, status: TaskStatus) {
  const { error } = await supabase
    .from('tasks')
    .update({
      status,
      completed_at: status === 'completed' ? new Date().toISOString() : null,
    })
    .eq('id', taskId);

  if (error) fail(error.message);
}

export async function deleteTask(taskId: string) {
  const { error } = await supabase.from('tasks').delete().eq('id', taskId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Entradas de dinero
// ---------------------------------------------------------------------------

export async function getIncomes(familyId: string): Promise<Income[]> {
  const { data, error } = await supabase
    .from('incomes')
    .select('*')
    .eq('family_id', familyId)
    .order('received_at', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) fail(error.message);
  return (data ?? []) as Income[];
}

export async function getMonthIncomes(
  familyId: string,
  from: string,
  to: string
): Promise<Income[]> {
  const { data, error } = await supabase
    .from('incomes')
    .select('*')
    .eq('family_id', familyId)
    .gte('received_at', from)
    .lte('received_at', to)
    .order('received_at', { ascending: false });

  if (error) fail(error.message);
  return (data ?? []) as Income[];
}

export async function createIncome(input: {
  familyId: string;
  userId: string;
  accountId: string | null;
  description: string;
  amount: number;
  receivedAt: string;
}) {
  const { data, error } = await supabase
    .from('incomes')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      account_id: input.accountId,
      description: input.description,
      amount: input.amount,
      received_at: input.receivedAt,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Income;
}

export async function updateIncome(input: {
  incomeId: string;
  accountId: string | null;
  description: string;
  amount: number;
  receivedAt: string;
}) {
  const { data, error } = await supabase
    .from('incomes')
    .update({
      account_id: input.accountId,
      description: input.description.trim(),
      amount: input.amount,
      received_at: input.receivedAt,
    })
    .eq('id', input.incomeId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Income;
}

export async function deleteIncome(incomeId: string) {
  const { error } = await supabase.from('incomes').delete().eq('id', incomeId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Gastos fijos
// ---------------------------------------------------------------------------

export async function getFixedExpenses(familyId: string): Promise<FixedExpense[]> {
  const { data, error } = await supabase
    .from('fixed_expenses')
    .select('*')
    .eq('family_id', familyId)
    .order('created_at', { ascending: true });

  if (error) fail(error.message);
  return (data ?? []) as FixedExpense[];
}

export async function createFixedExpense(input: {
  familyId: string;
  userId: string;
  accountId: string | null;
  name: string;
  amount: number;
  dayOfMonth: number;
}) {
  const { data, error } = await supabase
    .from('fixed_expenses')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      account_id: input.accountId,
      name: input.name,
      amount: input.amount,
      day_of_month: input.dayOfMonth,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as FixedExpense;
}

export async function updateFixedExpense(input: {
  fixedExpenseId: string;
  accountId: string | null;
  name: string;
  amount: number;
  dayOfMonth: number;
  active: boolean;
}) {
  const { data, error } = await supabase
    .from('fixed_expenses')
    .update({
      account_id: input.accountId,
      name: input.name.trim(),
      amount: input.amount,
      day_of_month: input.dayOfMonth,
      active: input.active,
    })
    .eq('id', input.fixedExpenseId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as FixedExpense;
}

export async function deleteFixedExpense(fixedExpenseId: string) {
  const { error } = await supabase.from('fixed_expenses').delete().eq('id', fixedExpenseId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Gastos variables
// ---------------------------------------------------------------------------

export async function getAllExpenses(familyId: string): Promise<Expense[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('family_id', familyId)
    .order('spent_at', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) fail(error.message);
  return (data ?? []) as Expense[];
}

export async function getMonthExpenses(
  familyId: string,
  from: string,
  to: string
): Promise<Expense[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('family_id', familyId)
    .gte('spent_at', from)
    .lte('spent_at', to)
    .order('spent_at', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) fail(error.message);
  return (data ?? []) as Expense[];
}

export async function createExpense(input: {
  familyId: string;
  userId: string;
  accountId: string | null;
  categoryId?: string | null;
  description: string;
  amount: number;
  spentAt: string;
}) {
  const { data, error } = await supabase
    .from('expenses')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      account_id: input.accountId,
      category_id: input.categoryId ?? null,
      description: input.description,
      amount: input.amount,
      spent_at: input.spentAt,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Expense;
}

export async function updateExpense(input: {
  expenseId: string;
  accountId: string | null;
  categoryId: string | null;
  description: string;
  amount: number;
  spentAt: string;
}) {
  const { data, error } = await supabase
    .from('expenses')
    .update({
      account_id: input.accountId,
      category_id: input.categoryId,
      description: input.description.trim(),
      amount: input.amount,
      spent_at: input.spentAt,
    })
    .eq('id', input.expenseId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Expense;
}

export async function deleteExpense(expenseId: string) {
  const { error } = await supabase.from('expenses').delete().eq('id', expenseId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Ajustes de la familia
// ---------------------------------------------------------------------------

export async function updateUsdRate(rate: number) {
  const { error } = await supabase.rpc('set_usd_rate', { p_rate: rate });
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Calendario
// ---------------------------------------------------------------------------

export async function getMonthEvents(
  familyId: string,
  from: string,
  to: string
): Promise<CalendarEvent[]> {
  const { data, error } = await supabase
    .from('calendar_events')
    .select('*')
    .eq('family_id', familyId)
    .gte('event_date', from)
    .lte('event_date', to)
    .order('event_date', { ascending: true })
    .order('event_time', { ascending: true });

  if (error) fail(error.message);
  return (data ?? []) as CalendarEvent[];
}

export async function createCalendarEvent(input: {
  familyId: string;
  userId: string;
  title: string;
  eventDate: string;
  eventTime: string;
}) {
  const { data, error } = await supabase
    .from('calendar_events')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      title: input.title,
      event_date: input.eventDate,
      event_time: input.eventTime,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as CalendarEvent;
}

export async function updateCalendarEvent(input: {
  eventId: string;
  title: string;
  eventDate: string;
  eventTime: string;
}) {
  const { data, error } = await supabase
    .from('calendar_events')
    .update({
      title: input.title.trim(),
      event_date: input.eventDate,
      event_time: input.eventTime,
    })
    .eq('id', input.eventId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as CalendarEvent;
}

export async function deleteCalendarEvent(eventId: string) {
  const { error } = await supabase.from('calendar_events').delete().eq('id', eventId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Notas
// ---------------------------------------------------------------------------

export async function getNotes(familyId: string): Promise<Note[]> {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('family_id', familyId)
    .order('pinned', { ascending: false })
    .order('updated_at', { ascending: false });

  if (error) fail(error.message);
  return (data ?? []) as Note[];
}

export async function createNote(input: {
  familyId: string;
  userId: string;
  title: string;
  body: string;
  pinned: boolean;
}) {
  const { data, error } = await supabase
    .from('notes')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      title: input.title.trim(),
      body: input.body.trim(),
      pinned: input.pinned,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Note;
}

export async function updateNote(input: {
  noteId: string;
  title: string;
  body: string;
  pinned: boolean;
}) {
  const { data, error } = await supabase
    .from('notes')
    .update({
      title: input.title.trim(),
      body: input.body.trim(),
      pinned: input.pinned,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.noteId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Note;
}

export async function deleteNote(noteId: string) {
  const { error } = await supabase.from('notes').delete().eq('id', noteId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Contactos
// ---------------------------------------------------------------------------

export async function getContacts(familyId: string): Promise<Contact[]> {
  const { data, error } = await supabase
    .from('contacts')
    .select('*')
    .eq('family_id', familyId)
    .order('name', { ascending: true });

  if (error) fail(error.message);
  return (data ?? []) as Contact[];
}

export async function createContact(input: {
  familyId: string;
  userId: string;
  name: string;
  phone: string;
  email: string;
  relationship: string;
  notes: string;
}) {
  const { data, error } = await supabase
    .from('contacts')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      name: input.name.trim(),
      phone: input.phone.trim() || null,
      email: input.email.trim() || null,
      relationship: input.relationship.trim() || null,
      notes: input.notes.trim() || null,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Contact;
}

export async function updateContact(input: {
  contactId: string;
  name: string;
  phone: string;
  email: string;
  relationship: string;
  notes: string;
}) {
  const { data, error } = await supabase
    .from('contacts')
    .update({
      name: input.name.trim(),
      phone: input.phone.trim() || null,
      email: input.email.trim() || null,
      relationship: input.relationship.trim() || null,
      notes: input.notes.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.contactId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Contact;
}

export async function deleteContact(contactId: string) {
  const { error } = await supabase.from('contacts').delete().eq('id', contactId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Compras
// ---------------------------------------------------------------------------

export async function getShoppingItems(familyId: string): Promise<ShoppingItem[]> {
  const { data, error } = await supabase
    .from('shopping_items')
    .select('*')
    .eq('family_id', familyId)
    .order('checked', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) fail(error.message);
  return (data ?? []) as ShoppingItem[];
}

export async function createShoppingItem(input: {
  familyId: string;
  userId: string;
  name: string;
  quantity: string;
}) {
  const { data, error } = await supabase
    .from('shopping_items')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      name: input.name.trim(),
      quantity: input.quantity.trim() || '1',
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as ShoppingItem;
}

export async function updateShoppingItem(input: {
  itemId: string;
  name?: string;
  quantity?: string;
  checked?: boolean;
}) {
  const { data, error } = await supabase
    .from('shopping_items')
    .update({
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.quantity !== undefined ? { quantity: input.quantity.trim() || '1' } : {}),
      ...(input.checked !== undefined ? { checked: input.checked } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.itemId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as ShoppingItem;
}

export async function deleteShoppingItem(itemId: string) {
  const { error } = await supabase.from('shopping_items').delete().eq('id', itemId);
  if (error) fail(error.message);
}

export async function clearCheckedShoppingItems(familyId: string) {
  const { error } = await supabase
    .from('shopping_items')
    .delete()
    .eq('family_id', familyId)
    .eq('checked', true);

  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Recetas
// ---------------------------------------------------------------------------

export async function getRecipes(familyId: string): Promise<Recipe[]> {
  const { data, error } = await supabase
    .from('recipes')
    .select('*')
    .eq('family_id', familyId)
    .order('title', { ascending: true });

  if (error) fail(error.message);
  return (data ?? []) as Recipe[];
}

export async function createRecipe(input: {
  familyId: string;
  userId: string;
  title: string;
  description: string;
  ingredients: string;
  steps: string;
  servings: number;
  prepMinutes: number;
}) {
  const { data, error } = await supabase
    .from('recipes')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      title: input.title.trim(),
      description: input.description.trim() || null,
      ingredients: input.ingredients.trim(),
      steps: input.steps.trim(),
      servings: input.servings,
      prep_minutes: input.prepMinutes,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Recipe;
}

export async function updateRecipe(input: {
  recipeId: string;
  title: string;
  description: string;
  ingredients: string;
  steps: string;
  servings: number;
  prepMinutes: number;
}) {
  const { data, error } = await supabase
    .from('recipes')
    .update({
      title: input.title.trim(),
      description: input.description.trim() || null,
      ingredients: input.ingredients.trim(),
      steps: input.steps.trim(),
      servings: input.servings,
      prep_minutes: input.prepMinutes,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.recipeId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Recipe;
}

export async function deleteRecipe(recipeId: string) {
  const { error } = await supabase.from('recipes').delete().eq('id', recipeId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Salud
// ---------------------------------------------------------------------------

export async function getHealthRecords(familyId: string): Promise<HealthRecord[]> {
  const { data, error } = await supabase
    .from('health_records')
    .select('*')
    .eq('family_id', familyId)
    .order('record_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) fail(error.message);
  return (data ?? []) as HealthRecord[];
}

export async function createHealthRecord(input: {
  familyId: string;
  userId: string;
  title: string;
  kind: HealthKind;
  memberId: string | null;
  recordDate: string;
  notes: string;
}) {
  const { data, error } = await supabase
    .from('health_records')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      title: input.title.trim(),
      kind: input.kind,
      member_id: input.memberId,
      record_date: input.recordDate,
      notes: input.notes.trim() || null,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as HealthRecord;
}

export async function updateHealthRecord(input: {
  recordId: string;
  title: string;
  kind: HealthKind;
  memberId: string | null;
  recordDate: string;
  notes: string;
}) {
  const { data, error } = await supabase
    .from('health_records')
    .update({
      title: input.title.trim(),
      kind: input.kind,
      member_id: input.memberId,
      record_date: input.recordDate,
      notes: input.notes.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.recordId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as HealthRecord;
}

export async function deleteHealthRecord(recordId: string) {
  const { error } = await supabase.from('health_records').delete().eq('id', recordId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Viajes
// ---------------------------------------------------------------------------

export async function getTrips(familyId: string): Promise<Trip[]> {
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .eq('family_id', familyId)
    .order('start_date', { ascending: true });

  if (error) fail(error.message);
  return (data ?? []) as Trip[];
}

export async function createTrip(input: {
  familyId: string;
  userId: string;
  destination: string;
  startDate: string;
  endDate: string;
  budget: number;
  notes: string;
}) {
  const { data, error } = await supabase
    .from('trips')
    .insert({
      family_id: input.familyId,
      created_by: input.userId,
      destination: input.destination.trim(),
      start_date: input.startDate,
      end_date: input.endDate,
      budget: input.budget,
      notes: input.notes.trim() || null,
    })
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Trip;
}

export async function updateTrip(input: {
  tripId: string;
  destination: string;
  startDate: string;
  endDate: string;
  budget: number;
  notes: string;
}) {
  const { data, error } = await supabase
    .from('trips')
    .update({
      destination: input.destination.trim(),
      start_date: input.startDate,
      end_date: input.endDate,
      budget: input.budget,
      notes: input.notes.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.tripId)
    .select('*')
    .single();

  if (error) fail(error.message);
  return data as Trip;
}

export async function deleteTrip(tripId: string) {
  const { error } = await supabase.from('trips').delete().eq('id', tripId);
  if (error) fail(error.message);
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

export function monthRange(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const from = new Date(year, month, 1);
  const to = new Date(year, month + 1, 0);

  const toISO = (value: Date) =>
    `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(
      value.getDate()
    ).padStart(2, '0')}`;

  return { from: toISO(from), to: toISO(to) };
}
