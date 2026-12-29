export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      devices: {
        Row: {
          created_at: string
          id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          token_hash: string
        }
        Update: {
          created_at?: string
          id?: string
          token_hash?: string
        }
        Relationships: []
      }
      dish_costs: {
        Row: {
          cost_cents: number
          dish_id: string
        }
        ComputedFields: never
        Insert: {
          cost_cents?: number
          dish_id: string
        }
        Update: {
          cost_cents?: number
          dish_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dish_costs_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: true
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
        ]
      }
      dishes: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          name: string
          price_cents: number
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name: string
          price_cents: number
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name?: string
          price_cents?: number
        }
        Relationships: []
      }
      missing_items: {
        Row: {
          created_at: string
          created_by: string
          detail: string
          id: string
          name: string
          resolved_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          detail?: string
          id?: string
          name: string
          resolved_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          detail?: string
          id?: string
          name?: string
          resolved_at?: string | null
        }
        Relationships: []
      }
      people: {
        Row: {
          created_at: string
          id: string
          must_change: boolean
          name: string
          role: string
          secret_hash: string
          session_version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          must_change?: boolean
          name: string
          role: string
          secret_hash: string
          session_version?: number
        }
        Update: {
          created_at?: string
          id?: string
          must_change?: boolean
          name?: string
          role?: string
          secret_hash?: string
          session_version?: number
        }
        Relationships: []
      }
      receipt_settings: {
        Row: {
          address: string
          business_name: string
          cnpj: string
          footer: string
          id: boolean
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          business_name?: string
          cnpj?: string
          footer?: string
          id?: boolean
          phone?: string
          updated_at?: string
        }
        Update: {
          address?: string
          business_name?: string
          cnpj?: string
          footer?: string
          id?: boolean
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      sale_costs: {
        Row: {
          cost_cents: number
          sale_id: string
        }
        ComputedFields: never
        Insert: {
          cost_cents: number
          sale_id: string
        }
        Update: {
          cost_cents?: number
          sale_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_costs_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_items: {
        Row: {
          dish_id: string | null
          dish_name: string
          id: string
          quantity: number
          sale_id: string
          unit_price_cents: number
        }
        ComputedFields: never
        Insert: {
          dish_id?: string | null
          dish_name: string
          id?: string
          quantity: number
          sale_id: string
          unit_price_cents: number
        }
        Update: {
          dish_id?: string | null
          dish_name?: string
          id?: string
          quantity?: number
          sale_id?: string
          unit_price_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "sale_items_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          created_at: string
          id: string
          number: number
          received_cents: number
          sold_by: string
          total_cents: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          number?: never
          received_cents: number
          sold_by: string
          total_cents: number
        }
        Update: {
          created_at?: string
          id?: string
          number?: never
          received_cents?: number
          sold_by?: string
          total_cents?: number
        }
        Relationships: []
      }
      sessions: {
        Row: {
          created_at: string
          device_id: string
          expires_at: string
          id: string
          person_id: string
          session_version: number
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id: string
          expires_at: string
          id?: string
          person_id: string
          session_version: number
          token_hash: string
        }
        Update: {
          created_at?: string
          device_id?: string
          expires_at?: string
          id?: string
          person_id?: string
          session_version?: number
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      sign_in_attempts: {
        Row: {
          attempts: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          attempts: number
          key: string
          window_start?: string
        }
        Update: {
          attempts?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          email: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancel_sale: {
        Args: { _is_owner: boolean; _person: string; _sale_id: string }
        Returns: boolean
      }
      register_sale: {
        Args: { _items: Json; _person: string; _received_cents: number }
        Returns: string
      }
      return_sign_in_attempt: { Args: { _key: string }; Returns: undefined }
      sales_by_day: {
        Args: { _days: number; _tz: string }
        Returns: {
          cost_cents: number
          day: string
          revenue_cents: number
          sales_count: number
        }[]
      }
      take_sign_in_attempt: {
        Args: { _key: string; _limit: number; _window: string }
        Returns: boolean
      }
      top_dishes: {
        Args: { _days: number; _tz: string }
        Returns: {
          dish_name: string
          quantity: number
          revenue_cents: number
        }[]
      }
    }
    Enums: {
      app_role: "owner" | "staff" | "pending"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["owner", "staff", "pending"],
    },
  },
} as const
