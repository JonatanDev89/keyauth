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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      app_users: {
        Row: {
          app_id: string
          ban_reason: string | null
          banned: boolean | null
          created_at: string
          email: string | null
          hwid: string | null
          id: string
          ip: string | null
          last_login: string | null
          password_hash: string
          subscription_expires: string | null
          subscription_id: string | null
          username: string
        }
        Insert: {
          app_id: string
          ban_reason?: string | null
          banned?: boolean | null
          created_at?: string
          email?: string | null
          hwid?: string | null
          id?: string
          ip?: string | null
          last_login?: string | null
          password_hash: string
          subscription_expires?: string | null
          subscription_id?: string | null
          username: string
        }
        Update: {
          app_id?: string
          ban_reason?: string | null
          banned?: boolean | null
          created_at?: string
          email?: string | null
          hwid?: string | null
          id?: string
          ip?: string | null
          last_login?: string | null
          password_hash?: string
          subscription_expires?: string | null
          subscription_id?: string | null
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_users_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_users_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscription_levels"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          created_at: string
          enabled: boolean | null
          hwid_lock: boolean | null
          id: string
          name: string
          owner_id: string | null
          secret: string
          updated_at: string
          version: string | null
        }
        Insert: {
          created_at?: string
          enabled?: boolean | null
          hwid_lock?: boolean | null
          id?: string
          name: string
          owner_id?: string | null
          secret?: string
          updated_at?: string
          version?: string | null
        }
        Update: {
          created_at?: string
          enabled?: boolean | null
          hwid_lock?: boolean | null
          id?: string
          name?: string
          owner_id?: string | null
          secret?: string
          updated_at?: string
          version?: string | null
        }
        Relationships: []
      }
      blacklist: {
        Row: {
          app_id: string
          created_at: string
          id: string
          reason: string | null
          type: string
          value: string
        }
        Insert: {
          app_id: string
          created_at?: string
          id?: string
          reason?: string | null
          type: string
          value: string
        }
        Update: {
          app_id?: string
          created_at?: string
          id?: string
          reason?: string | null
          type?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "blacklist_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      licenses: {
        Row: {
          app_id: string
          created_at: string
          duration_days: number | null
          enabled: boolean | null
          expires_at: string | null
          id: string
          license_key: string
          max_uses: number | null
          subscription_id: string | null
          used_count: number | null
        }
        Insert: {
          app_id: string
          created_at?: string
          duration_days?: number | null
          enabled?: boolean | null
          expires_at?: string | null
          id?: string
          license_key: string
          max_uses?: number | null
          subscription_id?: string | null
          used_count?: number | null
        }
        Update: {
          app_id?: string
          created_at?: string
          duration_days?: number | null
          enabled?: boolean | null
          expires_at?: string | null
          id?: string
          license_key?: string
          max_uses?: number | null
          subscription_id?: string | null
          used_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "licenses_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licenses_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscription_levels"
            referencedColumns: ["id"]
          },
        ]
      }
      logs: {
        Row: {
          action: string
          app_id: string
          created_at: string
          id: string
          ip: string | null
          message: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          app_id: string
          created_at?: string
          id?: string
          ip?: string | null
          message?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          app_id?: string
          created_at?: string
          id?: string
          ip?: string | null
          message?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "logs_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          approved: boolean | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
        }
        Insert: {
          approved?: boolean | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
        }
        Update: {
          approved?: boolean | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
        }
        Relationships: []
      }
      sessions: {
        Row: {
          app_id: string
          created_at: string
          expires_at: string
          hwid: string | null
          id: string
          ip: string | null
          session_id: string
          user_id: string | null
          validated: boolean | null
        }
        Insert: {
          app_id: string
          created_at?: string
          expires_at: string
          hwid?: string | null
          id?: string
          ip?: string | null
          session_id: string
          user_id?: string | null
          validated?: boolean | null
        }
        Update: {
          app_id?: string
          created_at?: string
          expires_at?: string
          hwid?: string | null
          id?: string
          ip?: string | null
          session_id?: string
          user_id?: string | null
          validated?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_levels: {
        Row: {
          app_id: string
          created_at: string
          id: string
          level: number
          name: string
        }
        Insert: {
          app_id: string
          created_at?: string
          id?: string
          level?: number
          name: string
        }
        Update: {
          app_id?: string
          created_at?: string
          id?: string
          level?: number
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_levels_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_variables: {
        Row: {
          created_at: string
          id: string
          user_id: string
          var_name: string
          var_value: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
          var_name: string
          var_value?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
          var_name?: string
          var_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_variables_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_license_key: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
