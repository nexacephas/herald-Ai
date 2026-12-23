export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Role = "admin" | "member";
export type DesignType = "flyer" | "lyrics" | "verse";

export type Profile = {
  id: string;
  email: string;
  display_name: string;
  role: Role;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          email: string;
          display_name?: string;
          role?: Role;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          display_name?: string;
          role?: Role;
          created_at?: string;
        };
        Relationships: [];
      };
      church_settings: {
        Row: {
          id: boolean;
          name: string;
          logo_path: string | null;
          primary_color: string;
          secondary_color: string;
          accent_color: string;
          heading_font: string;
          body_font: string;
          service_times: Json;
          address: string;
          social_handles: Json;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: boolean;
          name: string;
          logo_path?: string | null;
          primary_color?: string;
          secondary_color?: string;
          accent_color?: string;
          heading_font?: string;
          body_font?: string;
          service_times?: Json;
          address?: string;
          social_handles?: Json;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: boolean;
          name?: string;
          logo_path?: string | null;
          primary_color?: string;
          secondary_color?: string;
          accent_color?: string;
          heading_font?: string;
          body_font?: string;
          service_times?: Json;
          address?: string;
          social_handles?: Json;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "church_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      songs: {
        Row: {
          id: string;
          title: string;
          lyrics: string;
          slides: Json;
          created_by: string;
          created_at: string;
          updated_at: string;
          search_document: string;
        };
        Insert: {
          id?: string;
          title: string;
          lyrics: string;
          slides?: Json;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          lyrics?: string;
          slides?: Json;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "songs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      designs: {
        Row: {
          id: string;
          design_type: DesignType;
          title: string;
          payload: Json;
          export_path: string;
          text_path: string | null;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          design_type: DesignType;
          title: string;
          payload: Json;
          export_path: string;
          text_path?: string | null;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          design_type?: DesignType;
          title?: string;
          payload?: Json;
          export_path?: string;
          text_path?: string | null;
          created_by?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "designs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ai_backgrounds: {
        Row: {
          id: string;
          prompt: string;
          asset_path: string;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          prompt: string;
          asset_path: string;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          prompt?: string;
          asset_path?: string;
          created_by?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_backgrounds_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_team_member: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
