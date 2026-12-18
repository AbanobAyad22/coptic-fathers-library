export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      admin_emails: {
        Row: {
          email: string;
          role: string;
        };
        ComputedFields: never;
        Insert: {
          email: string;
          role?: string;
        };
        Update: {
          role?: string;
          email?: string;
        };
        Relationships: [];
      };
      contents: {
        Row: {
          created_by: string | null;
          published: boolean;
          body: string;
          created_at: string;
          father_id: string;
          id: string;
          source: string;
          source_url: string | null;
          title: string;
          topic_id: string | null;
          type: Database["public"]["Enums"]["content_type"];
        };
        ComputedFields: never;
        Insert: {
          created_by?: string | null;
          published?: boolean;
          body?: string;
          created_at?: string;
          father_id: string;
          id?: string;
          source?: string;
          source_url?: string | null;
          title: string;
          topic_id?: string | null;
          type: Database["public"]["Enums"]["content_type"];
        };
        Update: {
          created_by?: string | null;
          published?: boolean;
          body?: string;
          created_at?: string;
          father_id?: string;
          id?: string;
          source?: string;
          source_url?: string | null;
          title?: string;
          topic_id?: string | null;
          type?: Database["public"]["Enums"]["content_type"];
        };
        Relationships: [
          {
            foreignKeyName: "contents_father_id_fkey";
            columns: ["father_id"];
            isOneToOne: false;
            referencedRelation: "fathers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contents_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
        ];
      };
      fathers: {
        Row: {
          created_by: string | null;
          bio: string;
          birth_year: number | null;
          created_at: string;
          id: string;
          image_url: string | null;
          life_story: string;
          name: string;
          repose_year: number | null;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          created_by?: string | null;
          bio?: string;
          birth_year?: number | null;
          created_at?: string;
          id?: string;
          image_url?: string | null;
          life_story?: string;
          name: string;
          repose_year?: number | null;
          slug: string;
          sort_order?: number;
        };
        Update: {
          created_by?: string | null;
          bio?: string;
          birth_year?: number | null;
          created_at?: string;
          id?: string;
          image_url?: string | null;
          life_story?: string;
          name?: string;
          repose_year?: number | null;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      user_bible_state: {
        Row: { state: Json; updated_at: string; user_id: string };
        ComputedFields: never;
        Insert: { state?: Json; updated_at?: string; user_id?: string };
        Update: { state?: Json; updated_at?: string; user_id?: string };
        Relationships: [];
      };
      collections: {
        Row: { created_at: string; id: string; name: string; user_id: string };
        ComputedFields: never;
        Insert: { created_at?: string; id?: string; name: string; user_id?: string };
        Update: { created_at?: string; id?: string; name?: string; user_id?: string };
        Relationships: [];
      };
      collection_items: {
        Row: { collection_id: string; content_id: string; created_at: string };
        ComputedFields: never;
        Insert: { collection_id: string; content_id: string; created_at?: string };
        Update: { collection_id?: string; content_id?: string; created_at?: string };
        Relationships: [
          {
            foreignKeyName: "collection_items_collection_id_fkey";
            columns: ["collection_id"];
            isOneToOne: false;
            referencedRelation: "collections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "collection_items_content_id_fkey";
            columns: ["content_id"];
            isOneToOne: false;
            referencedRelation: "contents";
            referencedColumns: ["id"];
          },
        ];
      };
      editor_requests: {
        Row: { created_at: string; email: string; note: string; status: string; user_id: string };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          note?: string;
          status?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          note?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      reading_groups: {
        Row: {
          content_id: string;
          created_at: string;
          id: string;
          invite_code: string;
          name: string;
          owner_id: string;
          schedule_days: number[];
          schedule_time: string | null;
        };
        ComputedFields: never;
        Insert: {
          content_id: string;
          created_at?: string;
          id?: string;
          invite_code?: string;
          name: string;
          owner_id?: string;
          schedule_days?: number[];
          schedule_time?: string | null;
        };
        Update: {
          content_id?: string;
          created_at?: string;
          id?: string;
          invite_code?: string;
          name?: string;
          owner_id?: string;
          schedule_days?: number[];
          schedule_time?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reading_groups_content_id_fkey";
            columns: ["content_id"];
            isOneToOne: false;
            referencedRelation: "contents";
            referencedColumns: ["id"];
          },
        ];
      };
      group_members: {
        Row: {
          group_id: string;
          joined_at: string;
          last_read_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          group_id: string;
          joined_at?: string;
          user_id?: string;
        };
        Update: {
          group_id?: string;
          joined_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "reading_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      group_invites: {
        Row: {
          created_at: string;
          email: string;
          group_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          group_id: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          group_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_invites_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "reading_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      group_progress: {
        Row: {
          done_at: string;
          group_id: string;
          section: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          done_at?: string;
          group_id: string;
          section: string;
          user_id?: string;
        };
        Update: {
          done_at?: string;
          group_id?: string;
          section?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_progress_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "reading_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      group_posts: {
        Row: {
          body: string;
          created_at: string;
          group_id: string;
          id: string;
          kind: string;
          quote: string | null;
          section: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          created_at?: string;
          group_id: string;
          id?: string;
          kind: string;
          quote?: string | null;
          section?: string | null;
          user_id?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          group_id?: string;
          id?: string;
          kind?: string;
          quote?: string | null;
          section?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_posts_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "reading_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      user_notes: {
        Row: {
          content_id: string;
          created_at: string;
          id: string;
          note: string | null;
          quote: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content_id: string;
          created_at?: string;
          id?: string;
          note?: string | null;
          quote?: string | null;
          user_id?: string;
        };
        Update: {
          content_id?: string;
          created_at?: string;
          id?: string;
          note?: string | null;
          quote?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_notes_content_id_fkey";
            columns: ["content_id"];
            isOneToOne: false;
            referencedRelation: "contents";
            referencedColumns: ["id"];
          },
        ];
      };
      error_logs: {
        Row: {
          created_at: string;
          id: string;
          message: string;
          stack: string | null;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          message: string;
          stack?: string | null;
          url?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          message?: string;
          stack?: string | null;
          url?: string | null;
        };
        Relationships: [];
      };
      favorites: {
        Row: {
          content_id: string;
          created_at: string;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content_id: string;
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Update: {
          content_id?: string;
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favorites_content_id_fkey";
            columns: ["content_id"];
            isOneToOne: false;
            referencedRelation: "contents";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          body: string;
          created_at: string;
          email: string;
          id: string;
          kind: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          email: string;
          id?: string;
          kind: string;
          name: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          email?: string;
          id?: string;
          kind?: string;
          name?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string;
          id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          id: string;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      topics: {
        Row: {
          created_by: string | null;
          created_at: string;
          id: string;
          name: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          created_by?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          slug: string;
        };
        Update: {
          created_by?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          slug?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_group_invitation: {
        Args: { _group: string };
        Returns: undefined;
      };
      join_group_by_code: {
        Args: { _code: string };
        Returns: string;
      };
      my_group_invitations: {
        Args: Record<PropertyKey, never>;
        Returns: { group_id: string; group_name: string; content_title: string }[];
      };
      record_content_view: {
        Args: { _id: string };
        Returns: undefined;
      };
      most_read_contents: {
        Args: { _type?: string; _limit?: number };
        Returns: { content_id: string; views: number }[];
      };
      mark_group_read: {
        Args: { _group: string };
        Returns: undefined;
      };
      has_any_role: {
        Args: { _roles: string[] };
        Returns: boolean;
      };
      can_add_content: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: "admin" | "user" | "contributor" | "editor";
      content_type: "book" | "sermon" | "article" | "meditation" | "quote";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user", "contributor", "editor"],
      content_type: ["book", "sermon", "article", "meditation", "quote"],
    },
  },
} as const;
