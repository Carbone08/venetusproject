export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      application_events: {
        Row: {
          actor_id: string | null;
          application_id: string;
          created_at: string;
          description: string | null;
          event_type: string;
          id: string;
          payload: Json;
          title: string;
        };
        Insert: {
          actor_id?: string | null;
          application_id: string;
          created_at?: string;
          description?: string | null;
          event_type: string;
          id?: string;
          payload?: Json;
          title: string;
        };
        Update: {
          actor_id?: string | null;
          application_id?: string;
          created_at?: string;
          description?: string | null;
          event_type?: string;
          id?: string;
          payload?: Json;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "application_events_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
        ];
      };
      applications: {
        Row: {
          ai_evaluated_at: string | null;
          ai_model: string | null;
          breakdown: Json;
          candidate_id: string;
          created_at: string;
          extracted_data: Json | null;
          id: string;
          job_id: string;
          justification: string | null;
          match_score: number | null;
          match_tier: Database["public"]["Enums"]["match_tier"] | null;
          resume_url: string | null;
          status: Database["public"]["Enums"]["application_status"];
          transcript_text: string | null;
          updated_at: string;
          video_url: string | null;
        };
        Insert: {
          ai_evaluated_at?: string | null;
          ai_model?: string | null;
          breakdown?: Json;
          candidate_id: string;
          created_at?: string;
          extracted_data?: Json | null;
          id?: string;
          job_id: string;
          justification?: string | null;
          match_score?: number | null;
          match_tier?: Database["public"]["Enums"]["match_tier"] | null;
          resume_url?: string | null;
          status?: Database["public"]["Enums"]["application_status"];
          transcript_text?: string | null;
          updated_at?: string;
          video_url?: string | null;
        };
        Update: {
          ai_evaluated_at?: string | null;
          ai_model?: string | null;
          breakdown?: Json;
          candidate_id?: string;
          created_at?: string;
          extracted_data?: Json | null;
          id?: string;
          job_id?: string;
          justification?: string | null;
          match_score?: number | null;
          match_tier?: Database["public"]["Enums"]["match_tier"] | null;
          resume_url?: string | null;
          status?: Database["public"]["Enums"]["application_status"];
          transcript_text?: string | null;
          updated_at?: string;
          video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          diff: Json;
          entity: string;
          entity_id: string | null;
          id: string;
        };
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          diff?: Json;
          entity: string;
          entity_id?: string | null;
          id?: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          diff?: Json;
          entity?: string;
          entity_id?: string | null;
          id?: string;
        };
        Relationships: [];
      };
      feedbacks: {
        Row: {
          application_id: string;
          author_id: string;
          comment: string | null;
          competency_scores: Json;
          created_at: string;
          id: string;
          rating: number;
          updated_at: string;
        };
        Insert: {
          application_id: string;
          author_id: string;
          comment?: string | null;
          competency_scores?: Json;
          created_at?: string;
          id?: string;
          rating: number;
          updated_at?: string;
        };
        Update: {
          application_id?: string;
          author_id?: string;
          comment?: string | null;
          competency_scores?: Json;
          created_at?: string;
          id?: string;
          rating?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feedbacks_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
        ];
      };
      interviews: {
        Row: {
          application_id: string;
          created_at: string;
          id: string;
          interview_type: string;
          interviewer_id: string | null;
          interviewer_name: string | null;
          notes: string | null;
          scheduled_at: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          application_id: string;
          created_at?: string;
          id?: string;
          interview_type?: string;
          interviewer_id?: string | null;
          interviewer_name?: string | null;
          notes?: string | null;
          scheduled_at: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          application_id?: string;
          created_at?: string;
          id?: string;
          interview_type?: string;
          interviewer_id?: string | null;
          interviewer_name?: string | null;
          notes?: string | null;
          scheduled_at?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "interviews_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
        ];
      };
      jobs: {
        Row: {
          area: string;
          created_at: string;
          created_by: string | null;
          description: string | null;
          desired_skills: string[];
          id: string;
          location: string | null;
          min_score: number;
          required_certifications: string[];
          required_skills: string[];
          seats: number;
          status: Database["public"]["Enums"]["job_status"];
          title: string;
          updated_at: string;
          weight_certificacoes: number;
          weight_competencias: number;
          weight_experiencia: number;
          weight_formacao: number;
        };
        Insert: {
          area: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          desired_skills?: string[];
          id?: string;
          location?: string | null;
          min_score?: number;
          required_certifications?: string[];
          required_skills?: string[];
          seats?: number;
          status?: Database["public"]["Enums"]["job_status"];
          title: string;
          updated_at?: string;
          weight_certificacoes?: number;
          weight_competencias?: number;
          weight_experiencia?: number;
          weight_formacao?: number;
        };
        Update: {
          area?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          desired_skills?: string[];
          id?: string;
          location?: string | null;
          min_score?: number;
          required_certifications?: string[];
          required_skills?: string[];
          seats?: number;
          status?: Database["public"]["Enums"]["job_status"];
          title?: string;
          updated_at?: string;
          weight_certificacoes?: number;
          weight_competencias?: number;
          weight_experiencia?: number;
          weight_formacao?: number;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          link: string | null;
          message: string | null;
          read: boolean;
          title: string;
          type: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          link?: string | null;
          message?: string | null;
          read?: boolean;
          title: string;
          type?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          link?: string | null;
          message?: string | null;
          read?: boolean;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          full_name: string | null;
          id: string;
          phone: string | null;
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string | null;
          id: string;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string | null;
          id?: string;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      screening_queue: {
        Row: {
          application_id: string;
          attempts: number;
          created_at: string;
          enqueued_by: string | null;
          gupy_reference: string | null;
          id: string;
          last_error: string | null;
          payload: Json;
          processed_at: string | null;
          status: Database["public"]["Enums"]["queue_status"];
          updated_at: string;
        };
        Insert: {
          application_id: string;
          attempts?: number;
          created_at?: string;
          enqueued_by?: string | null;
          gupy_reference?: string | null;
          id?: string;
          last_error?: string | null;
          payload?: Json;
          processed_at?: string | null;
          status?: Database["public"]["Enums"]["queue_status"];
          updated_at?: string;
        };
        Update: {
          application_id?: string;
          attempts?: number;
          created_at?: string;
          enqueued_by?: string | null;
          gupy_reference?: string | null;
          id?: string;
          last_error?: string | null;
          payload?: Json;
          processed_at?: string | null;
          status?: Database["public"]["Enums"]["queue_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "screening_queue_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_rh: { Args: { _user_id: string }; Returns: boolean };
    };
    Enums: {
      app_role: "gerente" | "analista" | "candidato";
      application_status:
        "recebido" | "analisando" | "aprovado_pretriagem" | "enviado_gupy" | "reprovado";
      job_status: "rascunho" | "ativa" | "pausada" | "encerrada";
      match_tier: "excelente" | "bom" | "parcial" | "nao_recomendado";
      queue_status: "pending" | "processing" | "sent" | "failed";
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
      app_role: ["gerente", "analista", "candidato"],
      application_status: [
        "recebido",
        "analisando",
        "aprovado_pretriagem",
        "enviado_gupy",
        "reprovado",
      ],
      job_status: ["rascunho", "ativa", "pausada", "encerrada"],
      match_tier: ["excelente", "bom", "parcial", "nao_recomendado"],
      queue_status: ["pending", "processing", "sent", "failed"],
    },
  },
} as const;
