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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          beginner_friendly: boolean
          capacity: number
          category: string
          club_id: string | null
          cover_image_url: string | null
          created_at: string
          description_en: string
          description_th: string
          group_size: string
          host_id: string
          id: string
          is_demo: boolean
          is_featured: boolean
          joined_count: number
          languages: string[]
          location: string
          origin: string
          starts_at: string
          status: string
          title: string
          title_th: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          beginner_friendly?: boolean
          capacity: number
          category: string
          club_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          description_en?: string
          description_th?: string
          group_size?: string
          host_id: string
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          joined_count?: number
          languages?: string[]
          location: string
          origin?: string
          starts_at: string
          status?: string
          title: string
          title_th?: string
          updated_at?: string
        }
        Update: {
          beginner_friendly?: boolean
          capacity?: number
          category?: string
          club_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          description_en?: string
          description_th?: string
          group_size?: string
          host_id?: string
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          joined_count?: number
          languages?: string[]
          location?: string
          origin?: string
          starts_at?: string
          status?: string
          title?: string
          title_th?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_messages: {
        Row: {
          activity_id: string
          body: string
          created_at: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          body: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          activity_id?: string
          body?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_messages_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      buddy_matches: {
        Row: {
          a_accepted: boolean
          a_id: string
          activity_id: string
          b_accepted: boolean
          b_id: string
          created_at: string
          id: string
          meet_hint: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          a_accepted?: boolean
          a_id: string
          activity_id: string
          b_accepted?: boolean
          b_id: string
          created_at?: string
          id?: string
          meet_hint?: string
          status?: string
          updated_at?: string
        }
        Update: {
          a_accepted?: boolean
          a_id?: string
          activity_id?: string
          b_accepted?: boolean
          b_id?: string
          created_at?: string
          id?: string
          meet_hint?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "buddy_matches_a_id_fkey"
            columns: ["a_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buddy_matches_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buddy_matches_b_id_fkey"
            columns: ["b_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      buddy_requests: {
        Row: {
          activity_id: string
          created_at: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "buddy_requests_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buddy_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clubs: {
        Row: {
          created_at: string
          description: string
          id: string
          is_demo: boolean
          is_official_reference: boolean
          logo_url: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          is_demo?: boolean
          is_official_reference?: boolean
          logo_url?: string | null
          name: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          is_demo?: boolean
          is_official_reference?: boolean
          logo_url?: string | null
          name?: string
        }
        Relationships: []
      }
      comfort_prefs: {
        Row: {
          beginner_friendly_only: boolean
          group_sizes: string[]
          interests: string[]
          join_mode: string
          languages: string[]
          slots: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          beginner_friendly_only?: boolean
          group_sizes?: string[]
          interests?: string[]
          join_mode?: string
          languages?: string[]
          slots?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          beginner_friendly_only?: boolean
          group_sizes?: string[]
          interests?: string[]
          join_mode?: string
          languages?: string[]
          slots?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comfort_prefs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          activity_id: string | null
          created_at: string
          id: string
          message: string
          read_at: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          created_at?: string
          id?: string
          message: string
          read_at?: string | null
          type: string
          user_id: string
        }
        Update: {
          activity_id?: string | null
          created_at?: string
          id?: string
          message?: string
          read_at?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizers: {
        Row: {
          club_id: string | null
          created_at: string
          id: string
          notes: string
          organization_name: string
          user_id: string
          verification_status: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          club_id?: string | null
          created_at?: string
          id?: string
          notes?: string
          organization_name?: string
          user_id: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          club_id?: string | null
          created_at?: string
          id?: string
          notes?: string
          organization_name?: string
          user_id?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizers_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizers_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      participations: {
        Row: {
          activity_id: string
          created_at: string
          id: string
          mode: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          created_at?: string
          id?: string
          mode?: string
          user_id: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          id?: string
          mode?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "participations_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          academic_year: string
          avatar_url: string | null
          bio: string
          created_at: string
          display_name: string
          faculty: string
          id: string
          is_demo: boolean
          is_restricted: boolean
          kbu_email_verified: boolean
          member_type: string
          onboarding_completed: boolean
          ui_lang: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          avatar_url?: string | null
          bio?: string
          created_at?: string
          display_name?: string
          faculty?: string
          id: string
          is_demo?: boolean
          is_restricted?: boolean
          kbu_email_verified?: boolean
          member_type?: string
          onboarding_completed?: boolean
          ui_lang?: string
          updated_at?: string
        }
        Update: {
          academic_year?: string
          avatar_url?: string | null
          bio?: string
          created_at?: string
          display_name?: string
          faculty?: string
          id?: string
          is_demo?: boolean
          is_restricted?: boolean
          kbu_email_verified?: boolean
          member_type?: string
          onboarding_completed?: boolean
          ui_lang?: string
          updated_at?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          reporter_id: string
          resolution_note: string
          reviewed_by: string | null
          status: string
          target_id: string
          target_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          reporter_id: string
          resolution_note?: string
          reviewed_by?: string | null
          status?: string
          target_id: string
          target_type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string
          resolution_note?: string
          reviewed_by?: string | null
          status?: string
          target_id?: string
          target_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      block_user: { Args: { p_blocked_id: string }; Returns: Json }
      can_access_activity_chat: {
        Args: { target_activity: string; target_user: string }
        Returns: boolean
      }
      create_activity: {
        Args: {
          p_beginner_friendly?: boolean
          p_capacity?: number
          p_category?: string
          p_club_id?: string
          p_cover_image_url?: string
          p_description_en: string
          p_description_th?: string
          p_group_size?: string
          p_languages?: string[]
          p_location?: string
          p_origin?: string
          p_starts_at?: string
          p_title: string
          p_title_th?: string
        }
        Returns: Json
      }
      get_my_buddy_status: { Args: { p_activity_id?: string }; Returns: Json }
      has_role: {
        Args: { target_role: string; target_user: string }
        Returns: boolean
      }
      is_admin_or_mod: { Args: { target_user: string }; Returns: boolean }
      is_blocked_between: {
        Args: { user_a: string; user_b: string }
        Returns: boolean
      }
      is_verified_organizer: { Args: { target_user: string }; Returns: boolean }
      join_activity: {
        Args: { p_activity_id: string; p_mode?: string }
        Returns: Json
      }
      leave_activity: { Args: { p_activity_id: string }; Returns: Json }
      mark_notification_read: {
        Args: { p_notification_id?: string }
        Returns: Json
      }
      moderate_activity: {
        Args: { p_action: string; p_activity_id: string; p_reason?: string }
        Returns: Json
      }
      report_content: {
        Args: { p_reason: string; p_target_id: string; p_target_type: string }
        Returns: Json
      }
      request_buddy: { Args: { p_activity_id: string }; Returns: Json }
      request_organizer_verification: {
        Args: {
          p_club_id?: string
          p_notes?: string
          p_organization_name: string
        }
        Returns: Json
      }
      respond_match: {
        Args: { p_accept: boolean; p_match_id: string }
        Returns: Json
      }
      review_report: {
        Args: {
          p_report_id: string
          p_resolution_note?: string
          p_status: string
        }
        Returns: Json
      }
      send_activity_message: {
        Args: { p_activity_id: string; p_body: string }
        Returns: Json
      }
      set_user_restriction: {
        Args: { p_reason?: string; p_restricted: boolean; p_user_id: string }
        Returns: Json
      }
      unblock_user: { Args: { p_blocked_id: string }; Returns: Json }
      update_activity: {
        Args: {
          p_activity_id: string
          p_beginner_friendly?: boolean
          p_capacity?: number
          p_category?: string
          p_cover_image_url?: string
          p_description_en: string
          p_description_th?: string
          p_group_size?: string
          p_languages?: string[]
          p_location?: string
          p_starts_at?: string
          p_status?: string
          p_title: string
          p_title_th?: string
        }
        Returns: Json
      }
      verify_organizer: {
        Args: { p_decision: string; p_notes?: string; p_organizer_id: string }
        Returns: Json
      }
      withdraw_buddy: { Args: { p_activity_id: string }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
