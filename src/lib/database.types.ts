// Gerado a partir do banco do Supabase (generate_typescript_types). Não editar à mão.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.2'
  }
  public: {
    Tables: {
      deposits: {
        Row: {
          amount_cents: number
          created_at: string
          deposited_on: string
          group_id: string
          id: string
          institution: string
          note: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_cents: number
          created_at?: string
          deposited_on: string
          group_id: string
          id?: string
          institution: string
          note?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          deposited_on?: string
          group_id?: string
          id?: string
          institution?: string
          note?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'deposits_group_id_fkey'
            columns: ['group_id']
            isOneToOne: false
            referencedRelation: 'groups'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'deposits_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      group_members: {
        Row: { group_id: string; joined_at: string; role: string; user_id: string }
        Insert: { group_id: string; joined_at?: string; role?: string; user_id: string }
        Update: { group_id?: string; joined_at?: string; role?: string; user_id?: string }
        Relationships: [
          {
            foreignKeyName: 'group_members_group_id_fkey'
            columns: ['group_id']
            isOneToOne: false
            referencedRelation: 'groups'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'group_members_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      groups: {
        Row: {
          archived_at: string | null
          color: string
          created_at: string
          description: string | null
          icon: string
          goal_cents: number
          id: string
          name: string
          owner_id: string
          reminder_day: number | null
          target_date: string | null
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          color?: string
          created_at?: string
          description?: string | null
          icon?: string
          goal_cents: number
          id?: string
          name: string
          owner_id: string
          reminder_day?: number | null
          target_date?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          color?: string
          created_at?: string
          description?: string | null
          icon?: string
          goal_cents?: number
          id?: string
          name?: string
          owner_id?: string
          reminder_day?: number | null
          target_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'groups_owner_id_fkey'
            columns: ['owner_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      invites: {
        Row: {
          code: string
          created_at: string
          created_by: string
          expires_at: string | null
          group_id: string
          id: string
          max_uses: number | null
          revoked_at: string | null
          uses: number
        }
        Insert: {
          code: string
          created_at?: string
          created_by: string
          expires_at?: string | null
          group_id: string
          id?: string
          max_uses?: number | null
          revoked_at?: string | null
          uses?: number
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string
          expires_at?: string | null
          group_id?: string
          id?: string
          max_uses?: number | null
          revoked_at?: string | null
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: 'invites_group_id_fkey'
            columns: ['group_id']
            isOneToOne: false
            referencedRelation: 'groups'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_sent_at: string | null
          p256dh: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_sent_at?: string | null
          p256dh: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_sent_at?: string | null
          p256dh?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      withdrawals: {
        Row: {
          amount_cents: number
          created_at: string
          group_id: string
          id: string
          institution: string
          reason: string | null
          updated_at: string
          user_id: string
          withdrawn_on: string
        }
        Insert: {
          amount_cents: number
          created_at?: string
          group_id: string
          id?: string
          institution: string
          reason?: string | null
          updated_at?: string
          user_id: string
          withdrawn_on: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          group_id?: string
          id?: string
          institution?: string
          reason?: string | null
          updated_at?: string
          user_id?: string
          withdrawn_on?: string
        }
        Relationships: [
          {
            foreignKeyName: 'withdrawals_group_id_fkey'
            columns: ['group_id']
            isOneToOne: false
            referencedRelation: 'groups'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'withdrawals_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      group_monthly_totals: {
        Row: {
          deposited_cents: number | null
          group_id: string | null
          month: string | null
          withdrawn_cents: number | null
        }
        Relationships: []
      }
      group_progress: {
        Row: {
          deposited_cents: number | null
          deposits_count: number | null
          goal_cents: number | null
          group_id: string | null
          last_deposit_at: string | null
          last_deposit_on: string | null
          members_count: number | null
          percent: number | null
          remaining_cents: number | null
          total_cents: number | null
          last_withdrawal_on: string | null
          withdrawals_count: number | null
          withdrawn_cents: number | null
        }
        Relationships: []
      }
      my_deposit_reminders: {
        Row: {
          deposited_this_month: boolean | null
          due_on: string | null
          goal_reached: boolean | null
          group_id: string | null
          group_name: string | null
          month: string | null
          reminder_day: number | null
        }
        Relationships: []
      }
      member_totals: {
        Row: {
          avatar_url: string | null
          deposited_cents: number | null
          deposits_count: number | null
          full_name: string | null
          group_id: string | null
          is_member: boolean | null
          role: string | null
          share_percent: number | null
          total_cents: number | null
          user_id: string | null
          withdrawals_count: number | null
          withdrawn_cents: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      push_public_key: { Args: never; Returns: string }
      save_push_subscription: {
        Args: {
          p_auth: string
          p_endpoint: string
          p_p256dh: string
          p_user_agent?: string | null
        }
        Returns: undefined
      }
      create_invite: {
        Args: { p_group_id: string }
        Returns: {
          code: string
          created_at: string
          created_by: string
          expires_at: string | null
          group_id: string
          id: string
          max_uses: number | null
          revoked_at: string | null
          uses: number
        }
      }
      is_member: { Args: { p_group_id: string }; Returns: boolean }
      is_owner: { Args: { p_group_id: string }; Returns: boolean }
      join_group_by_code: { Args: { p_code: string }; Returns: string }
      preview_invite: {
        Args: { p_code: string }
        Returns: {
          already_member: boolean
          color: string
          icon: string
          group_id: string
          group_name: string
          members_count: number
          owner_name: string
          status: string
        }[]
      }
      shares_group_with: { Args: { p_user_id: string }; Returns: boolean }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

type PublicSchema = Database['public']
export type Tables<T extends keyof (PublicSchema['Tables'] & PublicSchema['Views'])> =
  (PublicSchema['Tables'] & PublicSchema['Views'])[T]['Row']
