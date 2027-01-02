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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      account_devices: {
        Row: {
          created_at: string
          device_key: string
          id: string
          label: string
          last_seen_at: string
          platform: string
          revoked_at: string | null
          session_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_key: string
          id?: string
          label?: string
          last_seen_at?: string
          platform?: string
          revoked_at?: string | null
          session_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_key?: string
          id?: string
          label?: string
          last_seen_at?: string
          platform?: string
          revoked_at?: string | null
          session_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      checklist_items: {
        Row: {
          created_at: string
          description: string | null
          id: string
          info_text: string | null
          link_or_notes: string | null
          sort_order: number
          status: Database["public"]["Enums"]["checklist_status"]
          title: string
          updated_at: string
          updated_by: string | null
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          info_text?: string | null
          link_or_notes?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["checklist_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
          visit_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          info_text?: string | null
          link_or_notes?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["checklist_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_items_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_template_items: {
        Row: {
          created_at: string
          description: string | null
          id: string
          sort_order: number
          template_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          template_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          template_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "checklist_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_templates: {
        Row: {
          congregation_id: string | null
          created_at: string
          id: string
          name: string
          requested_fields: Json | null
          superintendent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          congregation_id?: string | null
          created_at?: string
          id?: string
          name: string
          requested_fields?: Json | null
          superintendent_id: string
          updated_at?: string
        }
        Update: {
          congregation_id?: string | null
          created_at?: string
          id?: string
          name?: string
          requested_fields?: Json | null
          superintendent_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      circuit_big_event_parts: {
        Row: {
          assigned_to: string
          created_at: string
          decline_reason: string | null
          duration_min: number | null
          email_sent: boolean
          event_id: string
          id: string
          instructions: string | null
          outline_number: string | null
          part_time: string | null
          part_type_id: string | null
          part_type_label: string | null
          personal_code: string | null
          personal_token: string | null
          pin_hash: string | null
          responded_at: string | null
          show_next_speaker: boolean
          sort_order: number
          speaker_congregation: string | null
          speaker_name: string | null
          status: string
          superintendent_id: string
          symposium: boolean
          talk_includes: NonNullable<Json>
          theme: string
          time_mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string
          created_at?: string
          decline_reason?: string | null
          duration_min?: number | null
          email_sent?: boolean
          event_id: string
          id?: string
          instructions?: string | null
          outline_number?: string | null
          part_time?: string | null
          part_type_id?: string | null
          part_type_label?: string | null
          personal_code?: string | null
          personal_token?: string | null
          pin_hash?: string | null
          responded_at?: string | null
          show_next_speaker?: boolean
          sort_order?: number
          speaker_congregation?: string | null
          speaker_name?: string | null
          status?: string
          superintendent_id: string
          symposium?: boolean
          talk_includes?: NonNullable<Json>
          theme?: string
          time_mode?: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string
          created_at?: string
          decline_reason?: string | null
          duration_min?: number | null
          email_sent?: boolean
          event_id?: string
          id?: string
          instructions?: string | null
          outline_number?: string | null
          part_time?: string | null
          part_type_id?: string | null
          part_type_label?: string | null
          personal_code?: string | null
          personal_token?: string | null
          pin_hash?: string | null
          responded_at?: string | null
          show_next_speaker?: boolean
          sort_order?: number
          speaker_congregation?: string | null
          speaker_name?: string | null
          status?: string
          superintendent_id?: string
          symposium?: boolean
          talk_includes?: NonNullable<Json>
          theme?: string
          time_mode?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "circuit_big_event_parts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "circuit_big_events"
            referencedColumns: ["id"]
          },
        ]
      }
      circuit_big_events: {
        Row: {
          circuit_id: string | null
          created_at: string
          event_date: string | null
          event_type: string
          extra_info: string | null
          failed_attempts: number
          id: string
          link_mode: string
          location: string | null
          locked_until: string | null
          name: string
          notes: string | null
          public_code: string | null
          public_token: string
          start_time: string | null
          superintendent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          circuit_id?: string | null
          created_at?: string
          event_date?: string | null
          event_type?: string
          extra_info?: string | null
          failed_attempts?: number
          id?: string
          link_mode?: string
          location?: string | null
          locked_until?: string | null
          name: string
          notes?: string | null
          public_code?: string | null
          public_token?: string
          start_time?: string | null
          superintendent_id: string
          updated_at?: string
        }
        Update: {
          circuit_id?: string | null
          created_at?: string
          event_date?: string | null
          event_type?: string
          extra_info?: string | null
          failed_attempts?: number
          id?: string
          link_mode?: string
          location?: string | null
          locked_until?: string | null
          name?: string
          notes?: string | null
          public_code?: string | null
          public_token?: string
          start_time?: string | null
          superintendent_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "circuit_big_events_circuit_id_fkey"
            columns: ["circuit_id"]
            isOneToOne: false
            referencedRelation: "circuits"
            referencedColumns: ["id"]
          },
        ]
      }
      circuit_schedule_events: {
        Row: {
          circuit_id: string | null
          companion: string | null
          congregation_ids: string[]
          created_at: string
          end_time: string | null
          event_date: string
          event_type: string
          hide_notes_from_spouse: boolean
          id: string
          location: string | null
          notes: string | null
          scope: string
          start_time: string | null
          status: string
          superintendent_id: string
          title: string
          updated_at: string
          visible_to_spouse: boolean
        }
        ComputedFields: never
        Insert: {
          circuit_id?: string | null
          companion?: string | null
          congregation_ids?: string[]
          created_at?: string
          end_time?: string | null
          event_date: string
          event_type?: string
          hide_notes_from_spouse?: boolean
          id?: string
          location?: string | null
          notes?: string | null
          scope?: string
          start_time?: string | null
          status?: string
          superintendent_id: string
          title: string
          updated_at?: string
          visible_to_spouse?: boolean
        }
        Update: {
          circuit_id?: string | null
          companion?: string | null
          congregation_ids?: string[]
          created_at?: string
          end_time?: string | null
          event_date?: string
          event_type?: string
          hide_notes_from_spouse?: boolean
          id?: string
          location?: string | null
          notes?: string | null
          scope?: string
          start_time?: string | null
          status?: string
          superintendent_id?: string
          title?: string
          updated_at?: string
          visible_to_spouse?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "circuit_schedule_events_circuit_id_fkey"
            columns: ["circuit_id"]
            isOneToOne: false
            referencedRelation: "circuits"
            referencedColumns: ["id"]
          },
        ]
      }
      circuits: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
          superintendent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          superintendent_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          superintendent_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      congregation_access_allowed: {
        Row: {
          congregation_id: string
          created_at: string
          full_name: string
          id: string
          jw_username: string
          jw_username_key: string
          name_keys: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          congregation_id: string
          created_at?: string
          full_name: string
          id?: string
          jw_username: string
          jw_username_key: string
          name_keys?: string[]
          updated_at?: string
        }
        Update: {
          congregation_id?: string
          created_at?: string
          full_name?: string
          id?: string
          jw_username?: string
          jw_username_key?: string
          name_keys?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "congregation_access_allowed_congregation_id_fkey"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
        ]
      }
      congregation_access_blocks: {
        Row: {
          congregation_id: string
          created_at: string
          first_name: string
          id: string
          jw_username: string
          jw_username_key: string
          last_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          congregation_id: string
          created_at?: string
          first_name?: string
          id?: string
          jw_username: string
          jw_username_key: string
          last_name?: string
          updated_at?: string
        }
        Update: {
          congregation_id?: string
          created_at?: string
          first_name?: string
          id?: string
          jw_username?: string
          jw_username_key?: string
          last_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "congregation_access_blocks_congregation_id_fkey"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
        ]
      }
      congregation_access_devices: {
        Row: {
          approved_at: string | null
          approved_by_list: boolean
          congregation_id: string
          created_at: string
          first_name: string
          id: string
          jw_username: string
          jw_username_key: string
          key_hash: string
          label: string
          last_name: string
          last_seen_at: string
          platform: string
          revoked_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by_list?: boolean
          congregation_id: string
          created_at?: string
          first_name: string
          id?: string
          jw_username: string
          jw_username_key: string
          key_hash: string
          label?: string
          last_name: string
          last_seen_at?: string
          platform?: string
          revoked_at?: string | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by_list?: boolean
          congregation_id?: string
          created_at?: string
          first_name?: string
          id?: string
          jw_username?: string
          jw_username_key?: string
          key_hash?: string
          label?: string
          last_name?: string
          last_seen_at?: string
          platform?: string
          revoked_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "congregation_access_devices_congregation_id_fkey"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
        ]
      }
      congregation_access_pairings: {
        Row: {
          attempts: number
          code_hash: string
          congregation_id: string
          created_at: string
          device_id: string
          expires_at: string
          id: string
          updated_at: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          congregation_id: string
          created_at?: string
          device_id: string
          expires_at: string
          id?: string
          updated_at?: string
          used_at?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          congregation_id?: string
          created_at?: string
          device_id?: string
          expires_at?: string
          id?: string
          updated_at?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "congregation_access_pairings_congregation_id_fkey"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "congregation_access_pairings_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "congregation_access_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      congregations: {
        Row: {
          access_list_needs_approval: boolean
          circuit_id: string | null
          created_at: string
          elder_tab_password_created_by: string | null
          elder_tab_password_hash: string | null
          elder_tab_password_plain: string | null
          elder_tab_password_updated_at: string | null
          id: string
          invite_code: string
          is_active: boolean
          name: string
          superintendent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_list_needs_approval?: boolean
          circuit_id?: string | null
          created_at?: string
          elder_tab_password_created_by?: string | null
          elder_tab_password_hash?: string | null
          elder_tab_password_plain?: string | null
          elder_tab_password_updated_at?: string | null
          id?: string
          invite_code: string
          is_active?: boolean
          name: string
          superintendent_id: string
          updated_at?: string
        }
        Update: {
          access_list_needs_approval?: boolean
          circuit_id?: string | null
          created_at?: string
          elder_tab_password_created_by?: string | null
          elder_tab_password_hash?: string | null
          elder_tab_password_plain?: string | null
          elder_tab_password_updated_at?: string | null
          id?: string
          invite_code?: string
          is_active?: boolean
          name?: string
          superintendent_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "congregations_circuit_id_fkey"
            columns: ["circuit_id"]
            isOneToOne: false
            referencedRelation: "circuits"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_messages: {
        Row: {
          author: string
          body: string
          created_at: string
          id: string
          parent_id: string | null
          read_by_super: boolean
          read_by_wife: boolean
          superintendent_id: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author: string
          body: string
          created_at?: string
          id?: string
          parent_id?: string | null
          read_by_super?: boolean
          read_by_wife?: boolean
          superintendent_id: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          author?: string
          body?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          read_by_super?: boolean
          read_by_wife?: boolean
          superintendent_id?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_messages_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "couple_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      elder_agenda_templates: {
        Row: {
          blocks: NonNullable<Json>
          created_at: string
          id: string
          is_default: boolean
          name: string
          superintendent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocks?: NonNullable<Json>
          created_at?: string
          id?: string
          is_default?: boolean
          name: string
          superintendent_id?: string
          updated_at?: string
        }
        Update: {
          blocks?: NonNullable<Json>
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          superintendent_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      elder_encouragements: {
        Row: {
          address: string | null
          category:
            | Database["public"]["Enums"]["elder_encouragement_category"]
            | null
          contact: string | null
          created_at: string
          health_info: string | null
          id: string
          person_name: string | null
          sort_order: number
          source: Database["public"]["Enums"]["elder_event_source"]
          spiritual_info: string | null
          template_event_id: string | null
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?:
            | Database["public"]["Enums"]["elder_encouragement_category"]
            | null
          contact?: string | null
          created_at?: string
          health_info?: string | null
          id?: string
          person_name?: string | null
          sort_order?: number
          source?: Database["public"]["Enums"]["elder_event_source"]
          spiritual_info?: string | null
          template_event_id?: string | null
          updated_at?: string
          visit_id: string
        }
        Update: {
          address?: string | null
          category?:
            | Database["public"]["Enums"]["elder_encouragement_category"]
            | null
          contact?: string | null
          created_at?: string
          health_info?: string | null
          id?: string
          person_name?: string | null
          sort_order?: number
          source?: Database["public"]["Enums"]["elder_event_source"]
          spiritual_info?: string | null
          template_event_id?: string | null
          updated_at?: string
          visit_id?: string
        }
        Relationships: []
      }
      elder_local_matters: {
        Row: {
          created_at: string
          id: string
          info: string | null
          sort_order: number
          source: Database["public"]["Enums"]["elder_event_source"]
          sources: string | null
          subject: string | null
          suggested_by: string | null
          template_event_id: string | null
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          info?: string | null
          sort_order?: number
          source?: Database["public"]["Enums"]["elder_event_source"]
          sources?: string | null
          subject?: string | null
          suggested_by?: string | null
          template_event_id?: string | null
          updated_at?: string
          visit_id: string
        }
        Update: {
          created_at?: string
          id?: string
          info?: string | null
          sort_order?: number
          source?: Database["public"]["Enums"]["elder_event_source"]
          sources?: string | null
          subject?: string | null
          suggested_by?: string | null
          template_event_id?: string | null
          updated_at?: string
          visit_id?: string
        }
        Relationships: []
      }
      elder_meeting_agendas: {
        Row: {
          created_at: string
          id: string
          payload: NonNullable<Json>
          permissions: NonNullable<Json>
          published_at: string | null
          published_payload: Json | null
          superintendent_id: string
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          permissions?: NonNullable<Json>
          published_at?: string | null
          published_payload?: Json | null
          superintendent_id: string
          updated_at?: string
          visit_id: string
        }
        Update: {
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          permissions?: NonNullable<Json>
          published_at?: string | null
          published_payload?: Json | null
          superintendent_id?: string
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "elder_meeting_agendas_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: true
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      elder_pastoral_visits: {
        Row: {
          address: string | null
          companion: string | null
          created_at: string
          family_members: string | null
          family_name: string | null
          id: string
          slot_label: string | null
          sort_order: number
          source: Database["public"]["Enums"]["elder_event_source"]
          spiritual_info: string | null
          template_event_id: string | null
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          companion?: string | null
          created_at?: string
          family_members?: string | null
          family_name?: string | null
          id?: string
          slot_label?: string | null
          sort_order?: number
          source?: Database["public"]["Enums"]["elder_event_source"]
          spiritual_info?: string | null
          template_event_id?: string | null
          updated_at?: string
          visit_id: string
        }
        Update: {
          address?: string | null
          companion?: string | null
          created_at?: string
          family_members?: string | null
          family_name?: string | null
          id?: string
          slot_label?: string | null
          sort_order?: number
          source?: Database["public"]["Enums"]["elder_event_source"]
          spiritual_info?: string | null
          template_event_id?: string | null
          updated_at?: string
          visit_id?: string
        }
        Relationships: []
      }
      elder_program_template_events: {
        Row: {
          address: string | null
          category:
            | Database["public"]["Enums"]["elder_encouragement_category"]
            | null
          companion: string | null
          contact: string | null
          created_at: string
          family_members: string | null
          family_name: string | null
          field_group: string | null
          full_name: string | null
          health_info: string | null
          id: string
          info: string | null
          person_name: string | null
          purpose:
            | Database["public"]["Enums"]["elder_recommendation_purpose"]
            | null
          section: Database["public"]["Enums"]["elder_program_section"]
          slot_label: string | null
          sort_order: number
          sources: string | null
          spiritual_info: string | null
          subject: string | null
          suggested_by: string | null
          template_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?:
            | Database["public"]["Enums"]["elder_encouragement_category"]
            | null
          companion?: string | null
          contact?: string | null
          created_at?: string
          family_members?: string | null
          family_name?: string | null
          field_group?: string | null
          full_name?: string | null
          health_info?: string | null
          id?: string
          info?: string | null
          person_name?: string | null
          purpose?:
            | Database["public"]["Enums"]["elder_recommendation_purpose"]
            | null
          section: Database["public"]["Enums"]["elder_program_section"]
          slot_label?: string | null
          sort_order?: number
          sources?: string | null
          spiritual_info?: string | null
          subject?: string | null
          suggested_by?: string | null
          template_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          category?:
            | Database["public"]["Enums"]["elder_encouragement_category"]
            | null
          companion?: string | null
          contact?: string | null
          created_at?: string
          family_members?: string | null
          family_name?: string | null
          field_group?: string | null
          full_name?: string | null
          health_info?: string | null
          id?: string
          info?: string | null
          person_name?: string | null
          purpose?:
            | Database["public"]["Enums"]["elder_recommendation_purpose"]
            | null
          section?: Database["public"]["Enums"]["elder_program_section"]
          slot_label?: string | null
          sort_order?: number
          sources?: string | null
          spiritual_info?: string | null
          subject?: string | null
          suggested_by?: string | null
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "elder_program_template_events_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "elder_program_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      elder_program_template_sections: {
        Row: {
          additional_info: string
          created_at: string
          id: string
          section: Database["public"]["Enums"]["elder_program_section"]
          template_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_info?: string
          created_at?: string
          id?: string
          section: Database["public"]["Enums"]["elder_program_section"]
          template_id: string
          updated_at?: string
        }
        Update: {
          additional_info?: string
          created_at?: string
          id?: string
          section?: Database["public"]["Enums"]["elder_program_section"]
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "elder_program_template_sections_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "elder_program_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      elder_program_template_slots: {
        Row: {
          created_at: string
          id: string
          label: string
          sort_order: number
          template_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          sort_order?: number
          template_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          sort_order?: number
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "elder_program_template_slots_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "elder_program_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      elder_program_templates: {
        Row: {
          congregation_id: string | null
          created_at: string
          id: string
          name: string
          requested_fields: Json | null
          superintendent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          congregation_id?: string | null
          created_at?: string
          id?: string
          name: string
          requested_fields?: Json | null
          superintendent_id: string
          updated_at?: string
        }
        Update: {
          congregation_id?: string | null
          created_at?: string
          id?: string
          name?: string
          requested_fields?: Json | null
          superintendent_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      elder_program_visit_sections: {
        Row: {
          additional_info: string
          created_at: string
          id: string
          section: Database["public"]["Enums"]["elder_program_section"]
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          additional_info?: string
          created_at?: string
          id?: string
          section: Database["public"]["Enums"]["elder_program_section"]
          updated_at?: string
          visit_id: string
        }
        Update: {
          additional_info?: string
          created_at?: string
          id?: string
          section?: Database["public"]["Enums"]["elder_program_section"]
          updated_at?: string
          visit_id?: string
        }
        Relationships: []
      }
      elder_program_visit_slots: {
        Row: {
          created_at: string
          id: string
          label: string
          sort_order: number
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          sort_order?: number
          updated_at?: string
          visit_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          sort_order?: number
          updated_at?: string
          visit_id?: string
        }
        Relationships: []
      }
      elder_recommendations: {
        Row: {
          created_at: string
          family_members: string | null
          field_group: string | null
          full_name: string | null
          id: string
          info: string | null
          purpose:
            | Database["public"]["Enums"]["elder_recommendation_purpose"]
            | null
          sort_order: number
          source: Database["public"]["Enums"]["elder_event_source"]
          template_event_id: string | null
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_members?: string | null
          field_group?: string | null
          full_name?: string | null
          id?: string
          info?: string | null
          purpose?:
            | Database["public"]["Enums"]["elder_recommendation_purpose"]
            | null
          sort_order?: number
          source?: Database["public"]["Enums"]["elder_event_source"]
          template_event_id?: string | null
          updated_at?: string
          visit_id: string
        }
        Update: {
          created_at?: string
          family_members?: string | null
          field_group?: string | null
          full_name?: string | null
          id?: string
          info?: string | null
          purpose?:
            | Database["public"]["Enums"]["elder_recommendation_purpose"]
            | null
          sort_order?: number
          source?: Database["public"]["Enums"]["elder_event_source"]
          template_event_id?: string | null
          updated_at?: string
          visit_id?: string
        }
        Relationships: []
      }
      elder_tab_password_audit: {
        Row: {
          action: string
          actor_user_id: string
          congregation_id: string
          created_at: string
          id: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id: string
          congregation_id: string
          created_at?: string
          id?: string
          note?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string
          congregation_id?: string
          created_at?: string
          id?: string
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "elder_tab_password_audit_congregation_id_fkey"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
        ]
      }
      elders_servants_meetings: {
        Row: {
          closing_prayer: string | null
          created_at: string
          id: string
          location: string | null
          meeting_at: string | null
          opening_prayer: string | null
          theme: string | null
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          closing_prayer?: string | null
          created_at?: string
          id?: string
          location?: string | null
          meeting_at?: string | null
          opening_prayer?: string | null
          theme?: string | null
          updated_at?: string
          visit_id: string
        }
        Update: {
          closing_prayer?: string | null
          created_at?: string
          id?: string
          location?: string | null
          meeting_at?: string | null
          opening_prayer?: string | null
          theme?: string | null
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "elders_servants_meetings_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: true
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      field_assignments: {
        Row: {
          acompanhante: string | null
          acompanhante_for: string | null
          contact_phone: string | null
          created_at: string
          event_date: string
          id: string
          is_active: boolean
          meeting_point: string | null
          meeting_time: string | null
          ministry_modality: string | null
          notes: string | null
          period: string
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          acompanhante?: string | null
          acompanhante_for?: string | null
          contact_phone?: string | null
          created_at?: string
          event_date: string
          id?: string
          is_active?: boolean
          meeting_point?: string | null
          meeting_time?: string | null
          ministry_modality?: string | null
          notes?: string | null
          period: string
          updated_at?: string
          visit_id: string
        }
        Update: {
          acompanhante?: string | null
          acompanhante_for?: string | null
          contact_phone?: string | null
          created_at?: string
          event_date?: string
          id?: string
          is_active?: boolean
          meeting_point?: string | null
          meeting_time?: string | null
          ministry_modality?: string | null
          notes?: string | null
          period?: string
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "field_assignments_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      field_meeting_template_items: {
        Row: {
          auxiliary_leaders: string | null
          closing_prayer: string | null
          created_at: string
          day_offset: number
          id: string
          meeting_location: string | null
          meeting_time: string | null
          modality: Database["public"]["Enums"]["field_modality"]
          modality_other: string | null
          observations: string | null
          period: string
          requested_fields: string[]
          sort_order: number
          template_id: string
          territory_location: string | null
          territory_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auxiliary_leaders?: string | null
          closing_prayer?: string | null
          created_at?: string
          day_offset?: number
          id?: string
          meeting_location?: string | null
          meeting_time?: string | null
          modality?: Database["public"]["Enums"]["field_modality"]
          modality_other?: string | null
          observations?: string | null
          period?: string
          requested_fields?: string[]
          sort_order?: number
          template_id: string
          territory_location?: string | null
          territory_number?: string | null
          updated_at?: string
        }
        Update: {
          auxiliary_leaders?: string | null
          closing_prayer?: string | null
          created_at?: string
          day_offset?: number
          id?: string
          meeting_location?: string | null
          meeting_time?: string | null
          modality?: Database["public"]["Enums"]["field_modality"]
          modality_other?: string | null
          observations?: string | null
          period?: string
          requested_fields?: string[]
          sort_order?: number
          template_id?: string
          territory_location?: string | null
          territory_number?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "field_meeting_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "field_meeting_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      field_meeting_templates: {
        Row: {
          congregation_id: string | null
          created_at: string
          id: string
          modality: Database["public"]["Enums"]["field_modality"]
          modality_other: string | null
          name: string
          observations: string | null
          superintendent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          congregation_id?: string | null
          created_at?: string
          id?: string
          modality?: Database["public"]["Enums"]["field_modality"]
          modality_other?: string | null
          name: string
          observations?: string | null
          superintendent_id: string
          updated_at?: string
        }
        Update: {
          congregation_id?: string | null
          created_at?: string
          id?: string
          modality?: Database["public"]["Enums"]["field_modality"]
          modality_other?: string | null
          name?: string
          observations?: string | null
          superintendent_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      field_meetings: {
        Row: {
          auxiliary_leaders: string | null
          closing_prayer: string | null
          created_at: string
          event_date: string
          id: string
          is_active: boolean
          meeting_location: string | null
          meeting_time: string | null
          modality: Database["public"]["Enums"]["field_modality"]
          modality_other: string | null
          observations: string | null
          period: string
          requested_fields: string[] | null
          territory_location: string | null
          territory_number: string | null
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          auxiliary_leaders?: string | null
          closing_prayer?: string | null
          created_at?: string
          event_date: string
          id?: string
          is_active?: boolean
          meeting_location?: string | null
          meeting_time?: string | null
          modality?: Database["public"]["Enums"]["field_modality"]
          modality_other?: string | null
          observations?: string | null
          period: string
          requested_fields?: string[] | null
          territory_location?: string | null
          territory_number?: string | null
          updated_at?: string
          visit_id: string
        }
        Update: {
          auxiliary_leaders?: string | null
          closing_prayer?: string | null
          created_at?: string
          event_date?: string
          id?: string
          is_active?: boolean
          meeting_location?: string | null
          meeting_time?: string | null
          modality?: Database["public"]["Enums"]["field_modality"]
          modality_other?: string | null
          observations?: string | null
          period?: string
          requested_fields?: string[] | null
          territory_location?: string | null
          territory_number?: string | null
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "field_meetings_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      itinerary_weeks: {
        Row: {
          circuit_id: string | null
          created_at: string
          end_date: string
          id: string
          notes: string | null
          start_date: string
          superintendent_id: string
          updated_at: string
          week_type: string
        }
        ComputedFields: never
        Insert: {
          circuit_id?: string | null
          created_at?: string
          end_date: string
          id?: string
          notes?: string | null
          start_date: string
          superintendent_id?: string
          updated_at?: string
          week_type: string
        }
        Update: {
          circuit_id?: string | null
          created_at?: string
          end_date?: string
          id?: string
          notes?: string | null
          start_date?: string
          superintendent_id?: string
          updated_at?: string
          week_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "itinerary_weeks_circuit_id_fkey"
            columns: ["circuit_id"]
            isOneToOne: false
            referencedRelation: "circuits"
            referencedColumns: ["id"]
          },
        ]
      }
      letter_templates: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          name: string
          sort_order: number
          superintendent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id: string
          name?: string
          sort_order?: number
          superintendent_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          name?: string
          sort_order?: number
          superintendent_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      meal_day_notes: {
        Row: {
          created_at: string
          id: string
          meal_date: string
          notes: string
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          meal_date: string
          notes?: string
          updated_at?: string
          visit_id: string
        }
        Update: {
          created_at?: string
          id?: string
          meal_date?: string
          notes?: string
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_day_notes_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      meals: {
        Row: {
          contact_phone: string | null
          created_at: string
          host_name: string | null
          id: string
          is_active: boolean
          location: string | null
          meal_date: string
          meal_time: string | null
          notes: string | null
          type: Database["public"]["Enums"]["meal_type"]
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          contact_phone?: string | null
          created_at?: string
          host_name?: string | null
          id?: string
          is_active?: boolean
          location?: string | null
          meal_date: string
          meal_time?: string | null
          notes?: string | null
          type: Database["public"]["Enums"]["meal_type"]
          updated_at?: string
          visit_id: string
        }
        Update: {
          contact_phone?: string | null
          created_at?: string
          host_name?: string | null
          id?: string
          is_active?: boolean
          location?: string | null
          meal_date?: string
          meal_time?: string | null
          notes?: string | null
          type?: Database["public"]["Enums"]["meal_type"]
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meals_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_programs: {
        Row: {
          client_updated_at: string
          created_at: string
          id: string
          meeting_date: string
          monday: string
          parts: NonNullable<Json>
          start_time: string
          superintendent_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_updated_at?: string
          created_at?: string
          id: string
          meeting_date: string
          monday: string
          parts?: NonNullable<Json>
          start_time?: string
          superintendent_id?: string
          title?: string
          updated_at?: string
        }
        Update: {
          client_updated_at?: string
          created_at?: string
          id?: string
          meeting_date?: string
          monday?: string
          parts?: NonNullable<Json>
          start_time?: string
          superintendent_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      meeting_talk_template_elders: {
        Row: {
          closing_prayer: string | null
          created_at: string
          meeting_time: string | null
          observations: string | null
          opening_prayer: string | null
          template_id: string
          theme: string | null
          updated_at: string
          weekday: number | null
        }
        ComputedFields: never
        Insert: {
          closing_prayer?: string | null
          created_at?: string
          meeting_time?: string | null
          observations?: string | null
          opening_prayer?: string | null
          template_id: string
          theme?: string | null
          updated_at?: string
          weekday?: number | null
        }
        Update: {
          closing_prayer?: string | null
          created_at?: string
          meeting_time?: string | null
          observations?: string | null
          opening_prayer?: string | null
          template_id?: string
          theme?: string | null
          updated_at?: string
          weekday?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_talk_template_elders_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: true
            referencedRelation: "meeting_talk_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_talk_template_midweek: {
        Row: {
          chairman: string | null
          closing_prayer: string | null
          created_at: string
          final_song: string | null
          observations: string | null
          service_talk_theme: string | null
          template_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chairman?: string | null
          closing_prayer?: string | null
          created_at?: string
          final_song?: string | null
          observations?: string | null
          service_talk_theme?: string | null
          template_id: string
          updated_at?: string
        }
        Update: {
          chairman?: string | null
          closing_prayer?: string | null
          created_at?: string
          final_song?: string | null
          observations?: string | null
          service_talk_theme?: string | null
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_talk_template_midweek_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: true
            referencedRelation: "meeting_talk_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_talk_template_pioneer: {
        Row: {
          closing_prayer: string | null
          created_at: string
          location: string | null
          meeting_time: string | null
          observations: string | null
          opening_prayer: string | null
          template_id: string
          theme: string | null
          updated_at: string
          weekday: number | null
        }
        ComputedFields: never
        Insert: {
          closing_prayer?: string | null
          created_at?: string
          location?: string | null
          meeting_time?: string | null
          observations?: string | null
          opening_prayer?: string | null
          template_id: string
          theme?: string | null
          updated_at?: string
          weekday?: number | null
        }
        Update: {
          closing_prayer?: string | null
          created_at?: string
          location?: string | null
          meeting_time?: string | null
          observations?: string | null
          opening_prayer?: string | null
          template_id?: string
          theme?: string | null
          updated_at?: string
          weekday?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_talk_template_pioneer_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: true
            referencedRelation: "meeting_talk_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_talk_template_weekend_themes: {
        Row: {
          created_at: string
          id: string
          sort_order: number
          template_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          sort_order?: number
          template_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          sort_order?: number
          template_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_talk_template_weekend_themes_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "meeting_talk_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_talk_templates: {
        Row: {
          congregation_id: string | null
          created_at: string
          id: string
          name: string
          requested_fields: Json | null
          superintendent_id: string
          updated_at: string
          weekend_closing_song: string | null
          weekend_observations: string | null
          weekend_opening_song: string | null
          weekend_public_talk_theme: string | null
        }
        ComputedFields: never
        Insert: {
          congregation_id?: string | null
          created_at?: string
          id?: string
          name: string
          requested_fields?: Json | null
          superintendent_id: string
          updated_at?: string
          weekend_closing_song?: string | null
          weekend_observations?: string | null
          weekend_opening_song?: string | null
          weekend_public_talk_theme?: string | null
        }
        Update: {
          congregation_id?: string | null
          created_at?: string
          id?: string
          name?: string
          requested_fields?: Json | null
          superintendent_id?: string
          updated_at?: string
          weekend_closing_song?: string | null
          weekend_observations?: string | null
          weekend_opening_song?: string | null
          weekend_public_talk_theme?: string | null
        }
        Relationships: []
      }
      midweek_meetings: {
        Row: {
          chairman: string | null
          closing_prayer: string | null
          created_at: string
          id: string
          meeting_at: string | null
          service_talk_theme: string | null
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          chairman?: string | null
          closing_prayer?: string | null
          created_at?: string
          id?: string
          meeting_at?: string | null
          service_talk_theme?: string | null
          updated_at?: string
          visit_id: string
        }
        Update: {
          chairman?: string | null
          closing_prayer?: string | null
          created_at?: string
          id?: string
          meeting_at?: string | null
          service_talk_theme?: string | null
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "midweek_meetings_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: true
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      owner_activity_notifications: {
        Row: {
          context_name: string
          created_at: string
          id: number
          kind: string
          person_name: string
          source_id: string
          source_table: string
          superintendent_id: string
        }
        ComputedFields: never
        Insert: {
          context_name?: string
          created_at?: string
          id?: never
          kind: string
          person_name?: string
          source_id: string
          source_table: string
          superintendent_id: string
        }
        Update: {
          context_name?: string
          created_at?: string
          id?: never
          kind?: string
          person_name?: string
          source_id?: string
          source_table?: string
          superintendent_id?: string
        }
        Relationships: []
      }
      personal_outlines: {
        Row: {
          content_json: NonNullable<Json>
          created_at: string
          deleted_at: string | null
          folder_path: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_json?: NonNullable<Json>
          created_at?: string
          deleted_at?: string | null
          folder_path?: string
          id?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content_json?: NonNullable<Json>
          created_at?: string
          deleted_at?: string | null
          folder_path?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pioneer_meetings: {
        Row: {
          closing_prayer: string | null
          created_at: string
          id: string
          location: string | null
          meeting_at: string | null
          opening_prayer: string | null
          super_meeting_at: string | null
          theme: string | null
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          closing_prayer?: string | null
          created_at?: string
          id?: string
          location?: string | null
          meeting_at?: string | null
          opening_prayer?: string | null
          super_meeting_at?: string | null
          theme?: string | null
          updated_at?: string
          visit_id: string
        }
        Update: {
          closing_prayer?: string | null
          created_at?: string
          id?: string
          location?: string | null
          meeting_at?: string | null
          opening_prayer?: string | null
          super_meeting_at?: string | null
          theme?: string | null
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pioneer_meetings_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: true
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      pioneer_school_classes: {
        Row: {
          book_date: string | null
          book_location: string | null
          break_1: string | null
          break_2: string | null
          code: string
          created_at: string
          end_date: string | null
          id: string
          instructor_1: string | null
          instructor_2: string | null
          location: string | null
          lunch_end: string | null
          lunch_start: string | null
          name: string
          rehearsal_date: string | null
          rehearsal_location: string | null
          rehearsal_notes: string | null
          rehearsal_time: string | null
          saturday_end: string | null
          saturday_start: string | null
          school_id: string
          sort_order: number
          start_date: string | null
          superintendent_id: string
          updated_at: string
          week_end: string | null
          week_start: string | null
        }
        ComputedFields: never
        Insert: {
          book_date?: string | null
          book_location?: string | null
          break_1?: string | null
          break_2?: string | null
          code?: string
          created_at?: string
          end_date?: string | null
          id?: string
          instructor_1?: string | null
          instructor_2?: string | null
          location?: string | null
          lunch_end?: string | null
          lunch_start?: string | null
          name: string
          rehearsal_date?: string | null
          rehearsal_location?: string | null
          rehearsal_notes?: string | null
          rehearsal_time?: string | null
          saturday_end?: string | null
          saturday_start?: string | null
          school_id: string
          sort_order?: number
          start_date?: string | null
          superintendent_id: string
          updated_at?: string
          week_end?: string | null
          week_start?: string | null
        }
        Update: {
          book_date?: string | null
          book_location?: string | null
          break_1?: string | null
          break_2?: string | null
          code?: string
          created_at?: string
          end_date?: string | null
          id?: string
          instructor_1?: string | null
          instructor_2?: string | null
          location?: string | null
          lunch_end?: string | null
          lunch_start?: string | null
          name?: string
          rehearsal_date?: string | null
          rehearsal_location?: string | null
          rehearsal_notes?: string | null
          rehearsal_time?: string | null
          saturday_end?: string | null
          saturday_start?: string | null
          school_id?: string
          sort_order?: number
          start_date?: string | null
          superintendent_id?: string
          updated_at?: string
          week_end?: string | null
          week_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pioneer_school_classes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "pioneer_schools"
            referencedColumns: ["id"]
          },
        ]
      }
      pioneer_school_participants: {
        Row: {
          all_participants_accepted: boolean | null
          class_id: string
          code: string
          congregation: string | null
          created_at: string
          decline_reason: string | null
          id: string
          invite_sent: boolean
          name: string
          not_accepted_participant_ids: string[]
          phone: string | null
          pin_hash: string | null
          responded_at: string | null
          role: string
          role_other: string | null
          school_id: string
          sort_order: number
          status: string
          student_id: string | null
          superintendent_id: string
          task_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          all_participants_accepted?: boolean | null
          class_id: string
          code?: string
          congregation?: string | null
          created_at?: string
          decline_reason?: string | null
          id?: string
          invite_sent?: boolean
          name: string
          not_accepted_participant_ids?: string[]
          phone?: string | null
          pin_hash?: string | null
          responded_at?: string | null
          role?: string
          role_other?: string | null
          school_id: string
          sort_order?: number
          status?: string
          student_id?: string | null
          superintendent_id: string
          task_id: string
          updated_at?: string
        }
        Update: {
          all_participants_accepted?: boolean | null
          class_id?: string
          code?: string
          congregation?: string | null
          created_at?: string
          decline_reason?: string | null
          id?: string
          invite_sent?: boolean
          name?: string
          not_accepted_participant_ids?: string[]
          phone?: string | null
          pin_hash?: string | null
          responded_at?: string | null
          role?: string
          role_other?: string | null
          school_id?: string
          sort_order?: number
          status?: string
          student_id?: string | null
          superintendent_id?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pioneer_school_participants_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "pioneer_school_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pioneer_school_participants_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "pioneer_schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pioneer_school_participants_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "pioneer_school_students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pioneer_school_participants_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "pioneer_school_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      pioneer_school_pin_attempts: {
        Row: {
          attempts: number
          device_id: string
          locked_until: string | null
          school_id: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          device_id: string
          locked_until?: string | null
          school_id: string
          window_start?: string
        }
        Update: {
          attempts?: number
          device_id?: string
          locked_until?: string | null
          school_id?: string
          window_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "pioneer_school_pin_attempts_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "pioneer_schools"
            referencedColumns: ["id"]
          },
        ]
      }
      pioneer_school_students: {
        Row: {
          age: number | null
          attended: boolean | null
          book_format: string | null
          check_reason: string | null
          class_id: string | null
          code: string
          congregation: string
          congregation_number: string | null
          created_at: string
          decline_reason: string | null
          email: string | null
          family_id: string | null
          full_name: string
          id: string
          invite_sent: boolean
          invite_stale: boolean
          last_school: string | null
          lodging: boolean
          nickname: string | null
          no_phone: boolean
          notes: string | null
          phone: string | null
          pin_hash: string | null
          pioneer_start: string | null
          privilege: string | null
          responded_at: string | null
          school_id: string
          sex: string | null
          sex_source: string | null
          status: string
          superintendent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          attended?: boolean | null
          book_format?: string | null
          check_reason?: string | null
          class_id?: string | null
          code?: string
          congregation?: string
          congregation_number?: string | null
          created_at?: string
          decline_reason?: string | null
          email?: string | null
          family_id?: string | null
          full_name: string
          id?: string
          invite_sent?: boolean
          invite_stale?: boolean
          last_school?: string | null
          lodging?: boolean
          nickname?: string | null
          no_phone?: boolean
          notes?: string | null
          phone?: string | null
          pin_hash?: string | null
          pioneer_start?: string | null
          privilege?: string | null
          responded_at?: string | null
          school_id: string
          sex?: string | null
          sex_source?: string | null
          status?: string
          superintendent_id: string
          updated_at?: string
        }
        Update: {
          age?: number | null
          attended?: boolean | null
          book_format?: string | null
          check_reason?: string | null
          class_id?: string | null
          code?: string
          congregation?: string
          congregation_number?: string | null
          created_at?: string
          decline_reason?: string | null
          email?: string | null
          family_id?: string | null
          full_name?: string
          id?: string
          invite_sent?: boolean
          invite_stale?: boolean
          last_school?: string | null
          lodging?: boolean
          nickname?: string | null
          no_phone?: boolean
          notes?: string | null
          phone?: string | null
          pin_hash?: string | null
          pioneer_start?: string | null
          privilege?: string | null
          responded_at?: string | null
          school_id?: string
          sex?: string | null
          sex_source?: string | null
          status?: string
          superintendent_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pioneer_school_students_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "pioneer_school_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pioneer_school_students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "pioneer_schools"
            referencedColumns: ["id"]
          },
        ]
      }
      pioneer_school_tasks: {
        Row: {
          class_id: string
          created_at: string
          duration: string
          id: string
          instructions: string
          notes: string
          number: number
          rehearsal_date: string | null
          rehearsal_location: string | null
          rehearsal_notes: string | null
          rehearsal_time: string | null
          scene: string
          school_id: string
          superintendent_id: string
          title: string
          unit: string
          updated_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          duration?: string
          id?: string
          instructions?: string
          notes?: string
          number: number
          rehearsal_date?: string | null
          rehearsal_location?: string | null
          rehearsal_notes?: string | null
          rehearsal_time?: string | null
          scene?: string
          school_id: string
          superintendent_id: string
          title?: string
          unit?: string
          updated_at?: string
          weekday?: number
        }
        Update: {
          class_id?: string
          created_at?: string
          duration?: string
          id?: string
          instructions?: string
          notes?: string
          number?: number
          rehearsal_date?: string | null
          rehearsal_location?: string | null
          rehearsal_notes?: string | null
          rehearsal_time?: string | null
          scene?: string
          school_id?: string
          superintendent_id?: string
          title?: string
          unit?: string
          updated_at?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "pioneer_school_tasks_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "pioneer_school_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pioneer_school_tasks_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "pioneer_schools"
            referencedColumns: ["id"]
          },
        ]
      }
      pioneer_schools: {
        Row: {
          circuit_id: string | null
          created_at: string
          elderly_age: number
          id: string
          letter_template_id: string | null
          link_mode: string
          name: string
          superintendent_id: string
          task_letter_settings: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          circuit_id?: string | null
          created_at?: string
          elderly_age?: number
          id?: string
          letter_template_id?: string | null
          link_mode?: string
          name: string
          superintendent_id: string
          task_letter_settings?: Json | null
          updated_at?: string
        }
        Update: {
          circuit_id?: string | null
          created_at?: string
          elderly_age?: number
          id?: string
          letter_template_id?: string | null
          link_mode?: string
          name?: string
          superintendent_id?: string
          task_letter_settings?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      private_notes: {
        Row: {
          additional_info: string | null
          companion: string | null
          congregation_id: string | null
          content: string
          created_at: string
          deleted_at: string | null
          id: string
          involved_names: string | null
          note_date: string | null
          note_type: string
          payload: NonNullable<Json>
          superintendent_id: string
          title: string | null
          updated_at: string
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          additional_info?: string | null
          companion?: string | null
          congregation_id?: string | null
          content?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          involved_names?: string | null
          note_date?: string | null
          note_type?: string
          payload?: NonNullable<Json>
          superintendent_id: string
          title?: string | null
          updated_at?: string
          visit_id?: string | null
        }
        Update: {
          additional_info?: string | null
          companion?: string | null
          congregation_id?: string | null
          content?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          involved_names?: string | null
          note_date?: string | null
          note_type?: string
          payload?: NonNullable<Json>
          superintendent_id?: string
          title?: string | null
          updated_at?: string
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "private_notes_congregation_id_fkey"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "private_notes_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          circuit: string | null
          congregation_id: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
          username: string | null
          visit_features: Json | null
          wife_display_name: string | null
          wife_invite_code: string | null
        }
        ComputedFields: never
        Insert: {
          circuit?: string | null
          congregation_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
          username?: string | null
          visit_features?: Json | null
          wife_display_name?: string | null
          wife_invite_code?: string | null
        }
        Update: {
          circuit?: string | null
          congregation_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          username?: string | null
          visit_features?: Json | null
          wife_display_name?: string | null
          wife_invite_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_congregation_fk"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
        ]
      }
      program_template_items: {
        Row: {
          created_at: string
          day_offset: number
          id: string
          kind: string
          payload: NonNullable<Json>
          sort_order: number
          template_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_offset?: number
          id?: string
          kind: string
          payload?: NonNullable<Json>
          sort_order?: number
          template_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_offset?: number
          id?: string
          kind?: string
          payload?: NonNullable<Json>
          sort_order?: number
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "program_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      program_templates: {
        Row: {
          created_at: string
          general_observations: string | null
          id: string
          meal_day_notes: NonNullable<Json>
          name: string
          requested_fields: Json | null
          slot: number
          study_day_notes: NonNullable<Json>
          study_general_observations: string | null
          superintendent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          general_observations?: string | null
          id?: string
          meal_day_notes?: NonNullable<Json>
          name: string
          requested_fields?: Json | null
          slot: number
          study_day_notes?: NonNullable<Json>
          study_general_observations?: string | null
          superintendent_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          general_observations?: string | null
          id?: string
          meal_day_notes?: NonNullable<Json>
          name?: string
          requested_fields?: Json | null
          slot?: number
          study_day_notes?: NonNullable<Json>
          study_general_observations?: string | null
          superintendent_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      schedule_events: {
        Row: {
          created_at: string
          end_time: string | null
          event_date: string
          id: string
          is_active: boolean
          location: string | null
          notes: string | null
          start_time: string | null
          title: string
          type: Database["public"]["Enums"]["event_type"]
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_time?: string | null
          event_date: string
          id?: string
          is_active?: boolean
          location?: string | null
          notes?: string | null
          start_time?: string | null
          title: string
          type?: Database["public"]["Enums"]["event_type"]
          updated_at?: string
          visit_id: string
        }
        Update: {
          created_at?: string
          end_time?: string | null
          event_date?: string
          id?: string
          is_active?: boolean
          location?: string | null
          notes?: string | null
          start_time?: string | null
          title?: string
          type?: Database["public"]["Enums"]["event_type"]
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_events_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_tombstones: {
        Row: {
          deleted_at: string
          id: number
          row_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string
          id?: never
          row_id: string
          table_name: string
        }
        Update: {
          deleted_at?: string
          id?: never
          row_id?: string
          table_name?: string
        }
        Relationships: []
      }
      talk_themes: {
        Row: {
          congregation_id: string | null
          created_at: string
          id: string
          superintendent_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          congregation_id?: string | null
          created_at?: string
          id?: string
          superintendent_id: string
          title: string
          updated_at?: string
        }
        Update: {
          congregation_id?: string | null
          created_at?: string
          id?: string
          superintendent_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      transfer_drop_misses: {
        Row: {
          at: string
          id: number
          ip_hash: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: number
          ip_hash: string
        }
        Update: {
          at?: string
          id?: number
          ip_hash?: string
        }
        Relationships: []
      }
      transfer_drops: {
        Row: {
          created_at: string
          data: string
          expires_at: string
          id: string
          ip_hash: string
          iv: string
          kind: string
          lookup: string
          salt: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          expires_at?: string
          id?: string
          ip_hash: string
          iv: string
          kind: string
          lookup: string
          salt: string
        }
        Update: {
          created_at?: string
          data?: string
          expires_at?: string
          id?: string
          ip_hash?: string
          iv?: string
          kind?: string
          lookup?: string
          salt?: string
        }
        Relationships: []
      }
      transport_schedule: {
        Row: {
          all_day: boolean
          contact_phone: string | null
          created_at: string
          departure_time: string | null
          description: string | null
          direction: string | null
          driver_name: string
          event_date: string | null
          event_type: string | null
          id: string
          is_active: boolean
          notes: string | null
          return_time: string | null
          updated_at: string
          visit_id: string
          weekday: number | null
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          contact_phone?: string | null
          created_at?: string
          departure_time?: string | null
          description?: string | null
          direction?: string | null
          driver_name: string
          event_date?: string | null
          event_type?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          return_time?: string | null
          updated_at?: string
          visit_id: string
          weekday?: number | null
        }
        Update: {
          all_day?: boolean
          contact_phone?: string | null
          created_at?: string
          departure_time?: string | null
          description?: string | null
          direction?: string | null
          driver_name?: string
          event_date?: string | null
          event_type?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          return_time?: string | null
          updated_at?: string
          visit_id?: string
          weekday?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "transport_schedule_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          congregation_id: string | null
          created_at: string
          elder_position: Database["public"]["Enums"]["elder_position"] | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          congregation_id?: string | null
          created_at?: string
          elder_position?: Database["public"]["Enums"]["elder_position"] | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          congregation_id?: string | null
          created_at?: string
          elder_position?: Database["public"]["Enums"]["elder_position"] | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_congregation_id_fkey"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_packages: {
        Row: {
          checklist_template_id: string
          created_at: string
          elder_program_template_id: string
          field_template_id: string
          id: string
          meeting_talk_template_id: string
          name: string
          superintendent_id: string
          template_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checklist_template_id?: string
          created_at?: string
          elder_program_template_id?: string
          field_template_id?: string
          id?: string
          meeting_talk_template_id?: string
          name?: string
          superintendent_id?: string
          template_id?: string
          updated_at?: string
        }
        Update: {
          checklist_template_id?: string
          created_at?: string
          elder_program_template_id?: string
          field_template_id?: string
          id?: string
          meeting_talk_template_id?: string
          name?: string
          superintendent_id?: string
          template_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      visit_pending_updates: {
        Row: {
          backup_pdf_path: string | null
          created_at: string
          diff: NonNullable<Json>
          id: string
          resolved_at: string | null
          resolved_by: string | null
          template_id: string
          template_type: string
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          backup_pdf_path?: string | null
          created_at?: string
          diff?: NonNullable<Json>
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          template_id: string
          template_type: string
          updated_at?: string
          visit_id: string
        }
        Update: {
          backup_pdf_path?: string | null
          created_at?: string
          diff?: NonNullable<Json>
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          template_id?: string
          template_type?: string
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visit_pending_updates_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_template_overrides: {
        Row: {
          created_at: string
          elders_meeting_time: string | null
          elders_observations: string | null
          elders_weekday: number | null
          feature_overrides: Json | null
          field_observations: string | null
          midweek_final_song: string | null
          midweek_observations: string | null
          pioneer_meeting_time: string | null
          pioneer_observations: string | null
          pioneer_weekday: number | null
          program_general_observations: string | null
          updated_at: string
          visit_id: string
          weekend_closing_song: string | null
          weekend_observations: string | null
          weekend_opening_song: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          elders_meeting_time?: string | null
          elders_observations?: string | null
          elders_weekday?: number | null
          feature_overrides?: Json | null
          field_observations?: string | null
          midweek_final_song?: string | null
          midweek_observations?: string | null
          pioneer_meeting_time?: string | null
          pioneer_observations?: string | null
          pioneer_weekday?: number | null
          program_general_observations?: string | null
          updated_at?: string
          visit_id: string
          weekend_closing_song?: string | null
          weekend_observations?: string | null
          weekend_opening_song?: string | null
        }
        Update: {
          created_at?: string
          elders_meeting_time?: string | null
          elders_observations?: string | null
          elders_weekday?: number | null
          feature_overrides?: Json | null
          field_observations?: string | null
          midweek_final_song?: string | null
          midweek_observations?: string | null
          pioneer_meeting_time?: string | null
          pioneer_observations?: string | null
          pioneer_weekday?: number | null
          program_general_observations?: string | null
          updated_at?: string
          visit_id?: string
          weekend_closing_song?: string | null
          weekend_observations?: string | null
          weekend_opening_song?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visit_template_overrides_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: true
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      visits: {
        Row: {
          checklist_template_id: string | null
          congregation_id: string
          created_at: string
          elder_program_template_id: string | null
          end_date: string
          field_meeting_template_id: string | null
          id: string
          is_active: boolean
          last_applied_at: string | null
          meeting_talk_template_id: string | null
          start_date: string
          substitute_email: string | null
          substitute_name: string | null
          substitute_phone: string | null
          template_id: string | null
          template_snapshot: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checklist_template_id?: string | null
          congregation_id: string
          created_at?: string
          elder_program_template_id?: string | null
          end_date: string
          field_meeting_template_id?: string | null
          id?: string
          is_active?: boolean
          last_applied_at?: string | null
          meeting_talk_template_id?: string | null
          start_date: string
          substitute_email?: string | null
          substitute_name?: string | null
          substitute_phone?: string | null
          template_id?: string | null
          template_snapshot?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          checklist_template_id?: string | null
          congregation_id?: string
          created_at?: string
          elder_program_template_id?: string | null
          end_date?: string
          field_meeting_template_id?: string | null
          id?: string
          is_active?: boolean
          last_applied_at?: string | null
          meeting_talk_template_id?: string | null
          start_date?: string
          substitute_email?: string | null
          substitute_name?: string | null
          substitute_phone?: string | null
          template_id?: string | null
          template_snapshot?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_checklist_template_id_fkey"
            columns: ["checklist_template_id"]
            isOneToOne: false
            referencedRelation: "checklist_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_congregation_id_fkey"
            columns: ["congregation_id"]
            isOneToOne: false
            referencedRelation: "congregations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_field_meeting_template_id_fkey"
            columns: ["field_meeting_template_id"]
            isOneToOne: false
            referencedRelation: "field_meeting_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "program_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      weekend_meetings: {
        Row: {
          chairman: string | null
          created_at: string
          id: string
          meeting_at: string | null
          public_talk_theme: string | null
          talk_theme_id: string | null
          talk_theme_title: string | null
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          chairman?: string | null
          created_at?: string
          id?: string
          meeting_at?: string | null
          public_talk_theme?: string | null
          talk_theme_id?: string | null
          talk_theme_title?: string | null
          updated_at?: string
          visit_id: string
        }
        Update: {
          chairman?: string | null
          created_at?: string
          id?: string
          meeting_at?: string | null
          public_talk_theme?: string | null
          talk_theme_id?: string | null
          talk_theme_title?: string | null
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekend_meetings_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: true
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_sessions: {
        Args: { _user_id: string }
        Returns: {
          created_at: string
          id: string
          last_used_at: string
          user_agent: string
        }[]
      }
      cleanup_visit_pending_updates: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      delete_expired_circuit_events: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      elder_tab_password_is_set: {
        Args: { _congregation_id: string }
        Returns: boolean
      }
      gen_short_code: { Args: { _len?: number }; Returns: string }
      get_elder_tab_password: {
        Args: { _congregation_id: string }
        Returns: string
      }
      is_elder_coordinator: {
        Args: { _congregation_id: string }
        Returns: boolean
      }
      pioneer_school_pin_gate: {
        Args: { _device_id: string; _school_id: string }
        Returns: boolean
      }
      pioneer_school_pin_ok: {
        Args: { _device_id: string; _school_id: string }
        Returns: undefined
      }
      reorder_school_participants: {
        Args: { _ids: string[]; _owner: string; _task: string }
        Returns: {
          all_participants_accepted: boolean | null
          class_id: string
          code: string
          congregation: string | null
          created_at: string
          decline_reason: string | null
          id: string
          invite_sent: boolean
          name: string
          not_accepted_participant_ids: string[]
          phone: string | null
          pin_hash: string | null
          responded_at: string | null
          role: string
          role_other: string | null
          school_id: string
          sort_order: number
          status: string
          student_id: string | null
          superintendent_id: string
          task_id: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "pioneer_school_participants"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      revoke_account_sessions: {
        Args: { _session_ids: string[]; _user_id: string }
        Returns: number
      }
      ring_device_sync_ids: {
        Args: { _rows: Json; _table: string }
        Returns: undefined
      }
      set_elder_tab_password:
        | {
            Args: { _congregation_id: string; _new_password: string }
            Returns: undefined
          }
        | {
            Args: {
              _actor_user_id?: string
              _congregation_id: string
              _new_password: string
            }
            Returns: undefined
          }
      shift_visit_dates: {
        Args: { _days: number; _visit_id: string }
        Returns: undefined
      }
      verify_elder_tab_password: {
        Args: { _congregation_id: string; _password: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "superintendent" | "elder"
      checklist_status: "pending" | "done"
      elder_encouragement_category: "inactive" | "sick" | "special_privileges"
      elder_event_source: "template" | "manual"
      elder_position: "coordenador" | "secretario" | "sup_servico" | "corpo"
      elder_program_section:
        | "pastoral"
        | "encouragement"
        | "recommendations"
        | "local"
      elder_recommendation_purpose:
        | "ministerial_servant"
        | "elder"
        | "redesignation"
        | "removal"
        | "cca_change"
      event_type:
        | "field_morning"
        | "field_afternoon"
        | "elders_meeting"
        | "pioneers_meeting"
        | "midweek_meeting"
        | "weekend_meeting"
        | "other"
      field_modality:
        | "casa_em_casa"
        | "estudos_revisitas"
        | "telefone"
        | "cartas"
        | "telefone_cartas"
        | "grupo_de_campo"
        | "outro"
      meal_type: "lunch" | "dinner" | "breakfast"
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
      app_role: ["superintendent", "elder"],
      checklist_status: ["pending", "done"],
      elder_encouragement_category: ["inactive", "sick", "special_privileges"],
      elder_event_source: ["template", "manual"],
      elder_position: ["coordenador", "secretario", "sup_servico", "corpo"],
      elder_program_section: [
        "pastoral",
        "encouragement",
        "recommendations",
        "local",
      ],
      elder_recommendation_purpose: [
        "ministerial_servant",
        "elder",
        "redesignation",
        "removal",
        "cca_change",
      ],
      event_type: [
        "field_morning",
        "field_afternoon",
        "elders_meeting",
        "pioneers_meeting",
        "midweek_meeting",
        "weekend_meeting",
        "other",
      ],
      field_modality: [
        "casa_em_casa",
        "estudos_revisitas",
        "telefone",
        "cartas",
        "telefone_cartas",
        "grupo_de_campo",
        "outro",
      ],
      meal_type: ["lunch", "dinner", "breakfast"],
    },
  },
} as const
