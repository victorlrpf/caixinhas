import type { ReminderRow } from '@/lib/reminders'
import type { DepositWithAuthor } from '@/lib/api/deposits'
import type { GroupProgress, GroupWithProgress, MemberTotal } from '@/lib/api/groups'
import type { WithdrawalWithAuthor } from '@/lib/api/withdrawals'

let seq = 0
const nextId = () => `id-${++seq}`

export function makeDeposit(over: Partial<DepositWithAuthor> = {}): DepositWithAuthor {
  return {
    id: nextId(),
    group_id: 'g1',
    user_id: 'u1',
    amount_cents: 10000,
    institution: 'Nubank',
    deposited_on: '2026-12-10',
    note: null,
    created_at: '2026-12-10T12:00:00Z',
    updated_at: '2026-12-10T12:00:00Z',
    author: { full_name: 'Ana', avatar_url: null },
    ...over,
  }
}

export function makeWithdrawal(over: Partial<WithdrawalWithAuthor> = {}): WithdrawalWithAuthor {
  return {
    id: nextId(),
    group_id: 'g1',
    user_id: 'u1',
    amount_cents: 2000,
    institution: 'Nubank',
    withdrawn_on: '2026-12-12',
    reason: null,
    created_at: '2026-12-12T12:00:00Z',
    updated_at: '2026-12-12T12:00:00Z',
    author: { full_name: 'Ana', avatar_url: null },
    ...over,
  }
}

export function makeProgress(over: Partial<GroupProgress> = {}): GroupProgress {
  return {
    group_id: 'g1',
    goal_cents: 100000,
    total_cents: 25000,
    deposited_cents: 25000,
    withdrawn_cents: 0,
    remaining_cents: 75000,
    percent: 25,
    members_count: 2,
    deposits_count: 2,
    withdrawals_count: 0,
    last_deposit_at: null,
    last_deposit_on: null,
    last_withdrawal_on: null,
    ...over,
  }
}

export function makeGroup(over: Partial<GroupWithProgress> = {}): GroupWithProgress {
  return {
    id: 'g1',
    name: 'Viagem para a praia',
    description: null,
    color: 'sky',
    icon: 'plane',
    goal_cents: 100000,
    target_date: null,
    reminder_day: null,
    owner_id: 'u1',
    archived_at: null,
    created_at: '2026-12-01T12:00:00Z',
    updated_at: '2026-12-01T12:00:00Z',
    progress: makeProgress(),
    ...over,
  }
}

export function makeMemberTotal(over: Partial<MemberTotal> = {}): MemberTotal {
  return {
    group_id: 'g1',
    user_id: 'u1',
    full_name: 'Ana',
    avatar_url: null,
    role: 'owner',
    is_member: true,
    total_cents: 15000,
    deposited_cents: 15000,
    withdrawn_cents: 0,
    deposits_count: 1,
    withdrawals_count: 0,
    share_percent: 60,
    ...over,
  }
}

export function makeReminder(over: Partial<ReminderRow> = {}): ReminderRow {
  return {
    group_id: 'g1',
    group_name: 'Viagem para a praia',
    reminder_day: 10,
    month: '2026-12-01',
    due_on: '2026-12-10',
    deposited_this_month: false,
    goal_reached: false,
    ...over,
  }
}
