// Database types. Regenerate after every migration with `npm run db:types` (requires `npx supabase start`).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Timestamps = { created_at: string; updated_at: string };
type OptionalTimestamps = { created_at?: string; updated_at?: string };

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Timestamps & {
          full_name: string | null;
          id: string;
          locale: Database["public"]["Enums"]["app_locale"];
        };
        Insert: OptionalTimestamps & {
          full_name?: string | null;
          id: string;
          locale?: Database["public"]["Enums"]["app_locale"];
        };
        Update: OptionalTimestamps & {
          full_name?: string | null;
          id?: string;
          locale?: Database["public"]["Enums"]["app_locale"];
        };
        Relationships: [];
      };
      organizations: {
        Row: Timestamps & {
          id: string;
          name: string;
          business_type: Database["public"]["Enums"]["business_type"];
          product_line: Database["public"]["Enums"]["product_line"];
          default_locale: Database["public"]["Enums"]["app_locale"];
          timezone: string;
          created_by: string | null;
          public_enabled: boolean;
          public_reviews_enabled: boolean;
          public_slug: string | null;
          public_about: string | null;
          public_website: string | null;
          widget_key: string;
          widget_cap_days: number;
          score_goal: number;
          widget_seen_at: string | null;
          widget_seen_host: string | null;
          widget_seen_events: string[];
          widget_seen_details: string[];
        };
        Insert: OptionalTimestamps & {
          id?: string;
          name: string;
          business_type: Database["public"]["Enums"]["business_type"];
          product_line?: Database["public"]["Enums"]["product_line"];
          default_locale?: Database["public"]["Enums"]["app_locale"];
          timezone?: string;
          created_by?: string | null;
        };
        Update: OptionalTimestamps & {
          id?: string;
          name?: string;
          business_type?: Database["public"]["Enums"]["business_type"];
          default_locale?: Database["public"]["Enums"]["app_locale"];
          timezone?: string;
          created_by?: string | null;
          widget_cap_days?: number;
          score_goal?: number;
          public_enabled?: boolean;
          public_reviews_enabled?: boolean;
          public_slug?: string | null;
          public_about?: string | null;
          public_website?: string | null;
        };
        Relationships: [];
      };
      organization_members: {
        Row: Timestamps & {
          id: string;
          organization_id: string;
          user_id: string;
          role: Database["public"]["Enums"]["org_role"];
        };
        Insert: OptionalTimestamps & {
          id?: string;
          organization_id: string;
          user_id: string;
          role: Database["public"]["Enums"]["org_role"];
        };
        Update: OptionalTimestamps & {
          id?: string;
          organization_id?: string;
          user_id?: string;
          role?: Database["public"]["Enums"]["org_role"];
        };
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      organization_invitations: {
        Row: Timestamps & {
          id: string;
          organization_id: string;
          email: string;
          role: Database["public"]["Enums"]["org_role"];
          token_hash: string;
          invited_by: string | null;
          expires_at: string;
          accepted_at: string | null;
          accepted_by: string | null;
          revoked_at: string | null;
        };
        Insert: OptionalTimestamps & {
          id?: string;
          organization_id: string;
          email: string;
          role: Database["public"]["Enums"]["org_role"];
          token_hash: string;
          invited_by?: string | null;
          expires_at?: string;
          accepted_at?: string | null;
          accepted_by?: string | null;
          revoked_at?: string | null;
        };
        Update: OptionalTimestamps & {
          id?: string;
          organization_id?: string;
          email?: string;
          role?: Database["public"]["Enums"]["org_role"];
          token_hash?: string;
          invited_by?: string | null;
          expires_at?: string;
          accepted_at?: string | null;
          accepted_by?: string | null;
          revoked_at?: string | null;
        };
        Relationships: [];
      };
      locations: {
        Row: Timestamps & {
          id: string;
          organization_id: string;
          name: string;
          city: string | null;
          address: string | null;
          archived_at: string | null;
        };
        Insert: OptionalTimestamps & {
          id?: string;
          organization_id: string;
          name: string;
          city?: string | null;
          address?: string | null;
          archived_at?: string | null;
        };
        Update: OptionalTimestamps & {
          id?: string;
          organization_id?: string;
          name?: string;
          city?: string | null;
          address?: string | null;
          archived_at?: string | null;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          organization_id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          actor_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      studies: {
        Row: Timestamps & {
          id: string;
          organization_id: string;
          name: string;
          description: string | null;
          match_participants: boolean;
          archived_at: string | null;
          created_by: string | null;
        };
        Insert: never;
        Update: { name?: string; description?: string | null; match_participants?: boolean; archived_at?: string | null };
        Relationships: [];
      };
      surveys: {
        Row: Timestamps & {
          id: string;
          organization_id: string;
          name: string;
          status: Database["public"]["Enums"]["survey_status"];
          default_locale: Database["public"]["Enums"]["app_locale"];
          locales: Database["public"]["Enums"]["app_locale"][];
          questions: Json;
          thank_you: Json;
          theme: Json;
          current_version_id: string | null;
          has_unpublished_changes: boolean;
          created_by: string | null;
          study_id: string | null;
          study_phase: "pre" | "post" | null;
        };
        Insert: OptionalTimestamps & {
          id?: string;
          organization_id: string;
          name: string;
          status?: Database["public"]["Enums"]["survey_status"];
          default_locale?: Database["public"]["Enums"]["app_locale"];
          locales?: Database["public"]["Enums"]["app_locale"][];
          questions?: Json;
          thank_you?: Json;
          theme?: Json;
          current_version_id?: string | null;
          has_unpublished_changes?: boolean;
          created_by?: string | null;
          study_id?: string | null;
          study_phase?: "pre" | "post" | null;
        };
        Update: OptionalTimestamps & {
          id?: string;
          organization_id?: string;
          name?: string;
          status?: Database["public"]["Enums"]["survey_status"];
          default_locale?: Database["public"]["Enums"]["app_locale"];
          locales?: Database["public"]["Enums"]["app_locale"][];
          questions?: Json;
          thank_you?: Json;
          theme?: Json;
          current_version_id?: string | null;
          has_unpublished_changes?: boolean;
          created_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "surveys_study_id_fkey";
            columns: ["study_id"];
            isOneToOne: false;
            referencedRelation: "studies";
            referencedColumns: ["id"];
          },
        ];
      };
      survey_versions: {
        Row: {
          id: string;
          organization_id: string;
          survey_id: string;
          version: number;
          definition: Json;
          published_by: string | null;
          published_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          survey_id: string;
          version: number;
          definition: Json;
          published_by?: string | null;
          published_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          survey_id?: string;
          version?: number;
          definition?: Json;
          published_by?: string | null;
          published_at?: string;
        };
        Relationships: [];
      };
      survey_links: {
        Row: Timestamps & {
          id: string;
          organization_id: string;
          survey_id: string;
          location_id: string;
          public_code: string;
          is_active: boolean;
          widget_trigger: Database["public"]["Enums"]["widget_trigger"];
          widget_delay: number;
          widget_event: string | null;
          widget_audience: Json;
          widget_page: string | null;
          widget_repeat_days: number;
          widget_sample: number;
        };
        Insert: OptionalTimestamps & {
          id?: string;
          organization_id: string;
          survey_id: string;
          location_id: string;
          public_code: string;
          is_active?: boolean;
        };
        Update: OptionalTimestamps & {
          id?: string;
          organization_id?: string;
          survey_id?: string;
          location_id?: string;
          public_code?: string;
          is_active?: boolean;
          widget_trigger?: Database["public"]["Enums"]["widget_trigger"];
          widget_delay?: number;
          widget_event?: string | null;
          widget_audience?: Json;
          widget_page?: string | null;
          widget_repeat_days?: number;
          widget_sample?: number;
        };
        Relationships: [
          {
            foreignKeyName: "survey_links_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      survey_responses: {
        Row: {
          participant_code: string | null;
          context: Json | null;
          id: string;
          organization_id: string;
          survey_id: string;
          survey_version_id: string;
          location_id: string;
          link_id: string | null;
          submission_id: string;
          locale: Database["public"]["Enums"]["app_locale"];
          device_type: string | null;
          csat_score: number | null;
          nps_score: number | null;
          has_comment: boolean;
          submitted_at: string;
          status: Database["public"]["Enums"]["response_status"];
          is_read: boolean;
          is_important: boolean;
          comment_text: string | null;
          rating_sentiment: RatingSentiment | null;
          publish_consent: boolean;
          reviewer_name: string | null;
          public_reply: string | null;
          public_reply_at: string | null;
          handled_at: string | null;
          public_hidden_at: string | null;
        };
        Insert: never;
        Update: {
          status?: Database["public"]["Enums"]["response_status"];
          is_read?: boolean;
          is_important?: boolean;
          public_reply?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "survey_responses_survey_id_fkey";
            columns: ["survey_id"];
            isOneToOne: false;
            referencedRelation: "surveys";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "survey_responses_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "survey_responses_survey_version_id_fkey";
            columns: ["survey_version_id"];
            isOneToOne: false;
            referencedRelation: "survey_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      survey_answers: {
        Row: {
          id: string;
          organization_id: string;
          response_id: string;
          question_id: string;
          value_number: number | null;
          value_text: string | null;
          value_option_ids: string[] | null;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      feedback_tags: {
        Row: Timestamps & { id: string; organization_id: string; name: string };
        Insert: { organization_id: string; name: string };
        Update: never;
        Relationships: [];
      };
      coupon_offers: {
        Row: Timestamps & {
          id: string;
          organization_id: string;
          survey_id: string;
          location_id: string | null;
          discount_type: Database["public"]["Enums"]["coupon_discount_type"];
          discount_value: number;
          note: Json;
          valid_days: number;
          usage_limit: number | null;
          status: Database["public"]["Enums"]["coupon_offer_status"];
        };
        Insert: {
          organization_id: string;
          survey_id: string;
          location_id?: string | null;
          discount_type: Database["public"]["Enums"]["coupon_discount_type"];
          discount_value: number;
          note?: Json;
          valid_days?: number;
          usage_limit?: number | null;
        };
        Update: {
          location_id?: string | null;
          discount_type?: Database["public"]["Enums"]["coupon_discount_type"];
          discount_value?: number;
          note?: Json;
          valid_days?: number;
          usage_limit?: number | null;
          status?: Database["public"]["Enums"]["coupon_offer_status"];
        };
        Relationships: [
          {
            foreignKeyName: "coupon_offers_survey_id_organization_id_fkey";
            columns: ["survey_id", "organization_id"];
            isOneToOne: false;
            referencedRelation: "surveys";
            referencedColumns: ["id", "organization_id"];
          },
          {
            foreignKeyName: "coupon_offers_location_id_organization_id_fkey";
            columns: ["location_id", "organization_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id", "organization_id"];
          },
        ];
      };
      coupon_issuances: {
        Row: {
          id: string;
          organization_id: string;
          offer_id: string;
          response_id: string;
          code: string;
          discount_type: Database["public"]["Enums"]["coupon_discount_type"];
          discount_value: number;
          note: Json;
          issued_at: string;
          expires_at: string;
          redeemed_at: string | null;
          redeemed_by: string | null;
          redeemed_location_id: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      whatsapp_requests: {
        Row: {
          id: string;
          organization_id: string;
          link_id: string;
          token: string;
          phone_hash: string;
          phone_last4: string;
          locale: Database["public"]["Enums"]["app_locale"];
          order_ref: string | null;
          status: Database["public"]["Enums"]["whatsapp_status"];
          source: "manual" | "salla";
          provider_message_id: string | null;
          failure: string | null;
          response_id: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          answered_at: string | null;
        };
        Insert: {
          organization_id: string;
          link_id: string;
          token: string;
          phone_hash: string;
          phone_last4: string;
          locale: Database["public"]["Enums"]["app_locale"];
          order_ref?: string | null;
          status?: "sent" | "failed";
          source?: "manual" | "salla";
          provider_message_id?: string | null;
          failure?: string | null;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: "whatsapp_requests_link_id_organization_id_fkey";
            columns: ["link_id", "organization_id"];
            isOneToOne: false;
            referencedRelation: "survey_links";
            referencedColumns: ["id", "organization_id"];
          },
          {
            foreignKeyName: "whatsapp_requests_response_id_organization_id_fkey";
            columns: ["response_id", "organization_id"];
            isOneToOne: true;
            referencedRelation: "survey_responses";
            referencedColumns: ["id", "organization_id"];
          },
        ];
      };
      order_products: {
        Row: {
          id: string;
          organization_id: string;
          request_id: string;
          product_ref: string;
          name: string;
          image_url: string | null;
          position: number;
          created_at: string;
          updated_at: string;
        };
        Insert: { organization_id: string; request_id: string; product_ref: string; name: string; image_url?: string | null; position?: number };
        Update: never;
        Relationships: [];
      };
      product_review_summaries: {
        Row: {
          id: string;
          organization_id: string;
          product_ref: string;
          text_ar: Json;
          text_en: Json;
          based_on: number;
          model: string;
          prompt_version: string;
          generated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          product_ref: string;
          text_ar: Json;
          text_en: Json;
          based_on: number;
          model: string;
          prompt_version: string;
          generated_at?: string;
        };
        Update: {
          text_ar?: Json;
          text_en?: Json;
          based_on?: number;
          model?: string;
          prompt_version?: string;
          generated_at?: string;
        };
        Relationships: [];
      };
      product_reviews: {
        Row: {
          id: string;
          organization_id: string;
          request_id: string;
          product_ref: string;
          product_name: string;
          product_image: string | null;
          rating: number;
          comment: string | null;
          reviewer_name: string | null;
          publish_consent: boolean;
          public_hidden_at: string | null;
          submitted_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "product_reviews_request_id_organization_id_fkey";
            columns: ["request_id", "organization_id"];
            isOneToOne: false;
            referencedRelation: "whatsapp_requests";
            referencedColumns: ["id", "organization_id"];
          },
        ];
      };
      salla_connections: {
        Row: {
          id: string;
          organization_id: string;
          merchant_id: number;
          store_name: string;
          link_id: string | null;
          delay_days: number;
          locale: Database["public"]["Enums"]["app_locale"];
          auto_send: boolean;
          show_product_reviews: boolean;
          show_review_popups: boolean;
          store_seal: "off" | "hero" | "section";
          consent_confirmed_by: string | null;
          consent_confirmed_at: string | null;
          last_event_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: { organization_id: string; merchant_id: number; store_name: string; locale?: Database["public"]["Enums"]["app_locale"] };
        Update: {
          link_id?: string | null;
          delay_days?: number;
          locale?: Database["public"]["Enums"]["app_locale"];
          auto_send?: boolean;
          show_product_reviews?: boolean;
          show_review_popups?: boolean;
          store_seal?: "off" | "hero" | "section";
          store_name?: string;
          organization_id?: string;
          last_event_at?: string | null;
        };
        Relationships: [];
      };
      salla_orders: {
        Row: {
          id: string;
          organization_id: string;
          salla_order_id: number;
          reference: string | null;
          status: Database["public"]["Enums"]["salla_order_status"];
          send_after: string;
          skip_reason: string | null;
          request_id: string | null;
          attempts: number;
          created_at: string;
          updated_at: string;
        };
        Insert: { organization_id: string; salla_order_id: number; reference?: string | null; send_after: string };
        Update: {
          status?: Database["public"]["Enums"]["salla_order_status"];
          skip_reason?: string | null;
          request_id?: string | null;
          attempts?: number;
          send_after?: string;
        };
        Relationships: [];
      };
      meeting_requests: {
        Row: {
          id: string;
          starts_at: string;
          full_name: string;
          email: string;
          phone: string;
          company: string;
          locale: Database["public"]["Enums"]["app_locale"];
          created_at: string;
          status: "new" | "confirmed" | "held" | "customer" | "not_now" | "cancelled";
          meeting_link: string | null;
          notes: string | null;
          updated_at: string;
        };
        Insert: { id?: string; starts_at: string; full_name: string; email: string; phone: string; company: string; locale?: Database["public"]["Enums"]["app_locale"] };
        Update: { status?: "new" | "confirmed" | "held" | "customer" | "not_now" | "cancelled"; meeting_link?: string | null; notes?: string | null };
        Relationships: [];
      };
      notification_preferences: {
        Row: { organization_id: string; user_id: string; negative_alerts: boolean; weekly_report: boolean; updated_at: string };
        Insert: { organization_id: string; user_id: string; negative_alerts: boolean; weekly_report: boolean; updated_at?: string };
        Update: { negative_alerts?: boolean; weekly_report?: boolean; updated_at?: string };
        Relationships: [];
      };
      response_analyses: {
        Row: {
          id: string;
          organization_id: string;
          response_id: string;
          sentiment: Database["public"]["Enums"]["ai_sentiment"];
          praise_themes: string[];
          complaint_themes: string[];
          themes: string[];
          language: string | null;
          model: string;
          prompt_version: string;
          analyzed_at: string;
        };
        Insert: {
          organization_id: string;
          response_id: string;
          sentiment: Database["public"]["Enums"]["ai_sentiment"];
          praise_themes?: string[];
          complaint_themes?: string[];
          language?: string | null;
          model: string;
          prompt_version: string;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: "response_analyses_response_id_organization_id_fkey";
            columns: ["response_id", "organization_id"];
            isOneToOne: true;
            referencedRelation: "survey_responses";
            referencedColumns: ["id", "organization_id"];
          },
        ];
      };
      ai_insights: {
        Row: {
          id: string;
          organization_id: string;
          kind: "weekly_summary";
          period_start: string;
          period_end: string;
          observed: Json;
          interpretation: Json;
          model: string;
          prompt_version: string;
          created_at: string;
        };
        Insert: {
          organization_id: string;
          kind: "weekly_summary";
          period_start: string;
          period_end: string;
          observed: Json;
          interpretation: Json;
          model: string;
          prompt_version: string;
        };
        Update: never;
        Relationships: [];
      };
      ai_insight_evidence: {
        Row: { organization_id: string; insight_id: string; response_id: string };
        Insert: { organization_id: string; insight_id: string; response_id: string };
        Update: never;
        Relationships: [
          {
            foreignKeyName: "ai_insight_evidence_response_id_organization_id_fkey";
            columns: ["response_id", "organization_id"];
            isOneToOne: false;
            referencedRelation: "survey_responses";
            referencedColumns: ["id", "organization_id"];
          },
        ];
      };
      response_tags: {
        Row: { organization_id: string; response_id: string; tag_id: string; created_at: string };
        Insert: { organization_id: string; response_id: string; tag_id: string };
        Update: never;
        Relationships: [
          {
            foreignKeyName: "response_tags_response_id_organization_id_fkey";
            columns: ["response_id", "organization_id"];
            isOneToOne: false;
            referencedRelation: "survey_responses";
            referencedColumns: ["id", "organization_id"];
          },
          {
            foreignKeyName: "response_tags_tag_id_organization_id_fkey";
            columns: ["tag_id", "organization_id"];
            isOneToOne: false;
            referencedRelation: "feedback_tags";
            referencedColumns: ["id", "organization_id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      consume_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number };
        Returns: boolean;
      };
      create_organization: {
        Args: {
          p_name: string;
          p_business_type: Database["public"]["Enums"]["business_type"];
          p_default_locale: Database["public"]["Enums"]["app_locale"];
          p_location_name: string;
          p_location_city?: string | null;
          p_product_line?: Database["public"]["Enums"]["product_line"];
        };
        Returns: string;
      };
      list_organization_members: {
        Args: { p_organization_id: string };
        Returns: {
          member_id: string;
          user_id: string;
          role: Database["public"]["Enums"]["org_role"];
          full_name: string | null;
          email: string;
          joined_at: string;
        }[];
      };
      change_member_role: {
        Args: { p_member_id: string; p_role: Database["public"]["Enums"]["org_role"] };
        Returns: undefined;
      };
      remove_member: { Args: { p_member_id: string }; Returns: undefined };
      leave_organization: { Args: { p_organization_id: string }; Returns: undefined };
      create_invitation: {
        Args: {
          p_organization_id: string;
          p_email: string;
          p_role: Database["public"]["Enums"]["org_role"];
          p_token_hash: string;
        };
        Returns: string;
      };
      revoke_invitation: { Args: { p_invitation_id: string }; Returns: undefined };
      get_invitation: {
        Args: { p_token_hash: string };
        Returns: {
          organization_name: string;
          role: Database["public"]["Enums"]["org_role"];
          email: string;
          status: "pending" | "accepted" | "revoked" | "expired" | "email_mismatch";
        }[];
      };
      accept_invitation: { Args: { p_token_hash: string }; Returns: string };
      publish_survey: { Args: { p_survey_id: string }; Returns: string };
      set_survey_status: {
        Args: { p_survey_id: string; p_status: Database["public"]["Enums"]["survey_status"] };
        Returns: undefined;
      };
      get_public_survey: { Args: { p_code: string }; Returns: Json };
      create_study: {
        Args: {
          p_organization_id: string;
          p_name: string;
          p_description: string;
          p_match_participants: boolean;
          p_pre_name: string;
          p_post_name: string;
          p_locales: Database["public"]["Enums"]["app_locale"][];
          p_default_locale: Database["public"]["Enums"]["app_locale"];
          p_questions: Json;
          p_thank_you: Json;
          p_theme: Json;
        };
        Returns: string;
      };
      get_study_responses: { Args: { p_study_id: string }; Returns: Json };
      submit_survey_response: {
        Args: {
          p_code: string;
          p_version_id: string;
          p_submission_id: string;
          p_locale: Database["public"]["Enums"]["app_locale"];
          p_answers: Json;
          p_device_type: string;
          p_participant_code?: string;
          p_context?: Json;
        };
        Returns: string;
      };
      add_response_tag: { Args: { p_response_id: string; p_name: string }; Returns: string };
      issue_coupon: { Args: { p_response_id: string }; Returns: Json };
      whatsapp_opted_out: { Args: { p_phone_hash: string }; Returns: boolean };
      whatsapp_opt_out: { Args: { p_phone_hash: string }; Returns: undefined };
      update_whatsapp_status: {
        Args: { p_message_id: string; p_status: Database["public"]["Enums"]["whatsapp_status"]; p_failure?: string };
        Returns: undefined;
      };
      link_whatsapp_answer: { Args: { p_token: string; p_response_id: string }; Returns: boolean };
      get_review_products: { Args: { p_token: string }; Returns: Json };
      submit_product_reviews: { Args: { p_token: string; p_reviews: Json; p_name: string | null; p_publish: boolean }; Returns: number };
      get_product_reviews: { Args: { p_merchant_id: number; p_product: string; p_limit?: number }; Returns: Json | null };
      get_store_reviews: { Args: { p_merchant_id: number }; Returns: Json | null };
      product_summaries_due: {
        Args: { p_limit?: number };
        Returns: { organization_id: string; product_ref: string; product_name: string | null; comments: number }[];
      };
      salla_save_tokens: {
        Args: { p_merchant_id: number; p_access_token: string; p_refresh_token: string | null; p_expires_at: string | null };
        Returns: undefined;
      };
      salla_tokens_for: { Args: { p_merchant_id: number }; Returns: { access_token: string; refresh_token: string | null; expires_at: string | null }[] };
      salla_delete_tokens: { Args: { p_merchant_id: number }; Returns: undefined };
      is_platform_admin: { Args: Record<string, never>; Returns: boolean };
      booked_meeting_slots: { Args: { p_from: string; p_to: string }; Returns: string[] };
      notification_recipients: {
        Args: { p_organization_id: string; p_kind: "negative_alert" | "weekly_report" };
        Returns: { user_id: string; email: string; locale: Database["public"]["Enums"]["app_locale"]; full_name: string | null }[];
      };
      ai_pending_comments: {
        Args: { p_organization_id?: string | null; p_limit?: number };
        Returns: { id: string; organization_id: string; comment_text: string }[];
      };
      ai_weekly_observed: { Args: { p_organization_id: string; p_from: string; p_to: string }; Returns: Json };
      get_theme_counts: {
        Args: { p_organization_id: string; p_from: string; p_to: string; p_location_id?: string | null; p_survey_id?: string | null };
        Returns: Json;
      };
      lookup_coupon: { Args: { p_organization_id: string; p_code: string }; Returns: Json };
      redeem_coupon: { Args: { p_organization_id: string; p_code: string; p_location_id?: string | null }; Returns: Json };
      get_analytics: {
        Args: { p_organization_id: string; p_from: string; p_to: string; p_location_id?: string | null; p_survey_id?: string | null };
        Returns: Json;
      };
      get_question_stats: {
        Args: { p_organization_id: string; p_survey_id: string; p_from: string; p_to: string; p_location_id?: string | null };
        Returns: Json;
      };
      get_dashboard_trends: {
        Args: { p_organization_id: string; p_from: string; p_to: string; p_location_id?: string | null; p_survey_id?: string | null };
        Returns: Json;
      };
      get_store_dashboard: {
        Args: { p_organization_id: string; p_from: string; p_to: string; p_location_id?: string | null; p_survey_id?: string | null; p_now?: string };
        Returns: Json;
      };
      get_score_directory: {
        Args: { p_query?: string | null; p_type?: Database["public"]["Enums"]["business_type"] | null; p_limit?: number };
        Returns: Json;
      };
      get_score_profile: {
        Args: { p_slug: string };
        Returns: Json;
      };
      get_score_reviews: {
        Args: { p_slug: string; p_stars?: number | null; p_offset?: number; p_limit?: number };
        Returns: Json;
      };
      get_widget_config: {
        Args: { p_key: string };
        Returns: Json;
      };
      record_widget_seen: {
        Args: { p_key: string; p_host: string; p_events: string[]; p_details: string[] };
        Returns: undefined;
      };
      get_score_badge: {
        Args: { p_slug: string };
        Returns: Json;
      };
      can_publish_review: {
        Args: { p_submission_id: string };
        Returns: boolean;
      };
      publish_review: {
        Args: { p_submission_id: string; p_name: string };
        Returns: boolean;
      };
    };
    Enums: {
      app_locale: "ar" | "en";
      org_role: "owner" | "admin" | "manager" | "staff" | "viewer";
      survey_status: "draft" | "published" | "paused" | "archived";
      response_status: "new" | "in_progress" | "resolved";
      coupon_discount_type: "percent" | "amount";
      ai_sentiment: "positive" | "neutral" | "negative" | "mixed";
      coupon_offer_status: "active" | "paused" | "archived";
      product_line: "stores" | "online" | "software";
      widget_trigger: "button" | "time" | "event";
      whatsapp_status: "sent" | "delivered" | "read" | "answered" | "failed";
      salla_order_status: "waiting" | "sent" | "skipped" | "failed";
      business_type: "restaurant" | "cafe" | "retail" | "clinic" | "beauty" | "hotel" | "gym" | "entertainment" | "other";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type OrgRole = Database["public"]["Enums"]["org_role"];
export type BusinessType = Database["public"]["Enums"]["business_type"];
export type ProductLine = Database["public"]["Enums"]["product_line"];
export type WidgetTrigger = Database["public"]["Enums"]["widget_trigger"];
export type WhatsAppStatus = Database["public"]["Enums"]["whatsapp_status"];
export type SallaOrderStatus = Database["public"]["Enums"]["salla_order_status"];
export type SurveyStatus = Database["public"]["Enums"]["survey_status"];
export type ResponseStatus = Database["public"]["Enums"]["response_status"];
export type RatingSentiment = "positive" | "neutral" | "negative";
export type CouponDiscountType = Database["public"]["Enums"]["coupon_discount_type"];
export type CouponOfferStatus = Database["public"]["Enums"]["coupon_offer_status"];
