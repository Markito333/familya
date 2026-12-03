export type Role = 'admin' | 'member';

export type Family = {
  id: string;
  name: string;
  currency: string;
  invite_code: string;
  usd_rate: number | string | null;
  created_by: string;
  created_at: string;
};

export type Profile = {
  id: string;
  family_id: string | null;
  display_name: string;
  role: Role;
  created_at: string;
};

export type Account = {
  id: string;
  family_id: string;
  name: string;
  icon: string;
  color: string;
  initial_amount: number;
  created_by: string;
  created_at: string;
};

export type Income = {
  id: string;
  family_id: string;
  account_id: string | null;
  description: string;
  amount: number;
  received_at: string;
  created_by: string | null;
  created_at: string;
};

export type FixedExpense = {
  id: string;
  family_id: string;
  account_id: string | null;
  name: string;
  amount: number;
  day_of_month: number;
  active: boolean;
  created_by: string | null;
  created_at: string;
};

export type Expense = {
  id: string;
  family_id: string;
  account_id: string | null;
  category_id: string | null;
  description: string;
  amount: number;
  spent_at: string;
  created_by: string | null;
  created_at: string;
};

export type ExpenseCategory = {
  id: string;
  family_id: string;
  name: string;
  icon: string | null;
  color: string | null;
  created_at: string;
};

export type TaskStatus = 'pending' | 'completed';

export type Task = {
  id: string;
  family_id: string;
  title: string;
  description: string | null;
  assignee_id: string | null;
  created_by: string;
  status: TaskStatus;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
};

export type CalendarEvent = {
  id: string;
  family_id: string;
  title: string;
  event_date: string;
  event_time: string;
  created_by: string;
  created_at: string;
};

export type Note = {
  id: string;
  family_id: string;
  title: string;
  body: string;
  pinned: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type Contact = {
  id: string;
  family_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  relationship: string | null;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type ShoppingItem = {
  id: string;
  family_id: string;
  name: string;
  quantity: string;
  checked: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type Recipe = {
  id: string;
  family_id: string;
  title: string;
  description: string | null;
  ingredients: string;
  steps: string;
  servings: number;
  prep_minutes: number;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type HealthKind = 'appointment' | 'medication' | 'symptom' | 'other';

export type HealthRecord = {
  id: string;
  family_id: string;
  title: string;
  kind: HealthKind;
  member_id: string | null;
  record_date: string;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type Trip = {
  id: string;
  family_id: string;
  destination: string;
  start_date: string;
  end_date: string;
  budget: number;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};
