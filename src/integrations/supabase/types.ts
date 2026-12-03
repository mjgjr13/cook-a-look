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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          read_at: string | null
          recipient_id: string
          sender_id: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
          subject?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
          subject?: string | null
        }
        Relationships: []
      }
      advisor_applications: {
        Row: {
          admin_notes: string | null
          bio: string
          created_at: string
          date_of_birth: string | null
          email: string
          experience: string | null
          first_name: string
          id: string
          id_document_storage_path: string | null
          id_document_url: string | null
          in_person: boolean | null
          instagram: string
          last_name: string
          linkedin: string | null
          liveness_verified: boolean | null
          phone: string | null
          portfolio: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          selfie_storage_path: string | null
          selfie_url: string | null
          specialty: string
          status: string
          tiktok: string | null
          updated_at: string
          user_id: string
          verification_photos_deleted_at: string | null
          virtual: boolean | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          bio: string
          created_at?: string
          date_of_birth?: string | null
          email: string
          experience?: string | null
          first_name: string
          id?: string
          id_document_storage_path?: string | null
          id_document_url?: string | null
          in_person?: boolean | null
          instagram: string
          last_name: string
          linkedin?: string | null
          liveness_verified?: boolean | null
          phone?: string | null
          portfolio?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_storage_path?: string | null
          selfie_url?: string | null
          specialty: string
          status?: string
          tiktok?: string | null
          updated_at?: string
          user_id: string
          verification_photos_deleted_at?: string | null
          virtual?: boolean | null
        }
        Update: {
          admin_notes?: string | null
          bio?: string
          created_at?: string
          date_of_birth?: string | null
          email?: string
          experience?: string | null
          first_name?: string
          id?: string
          id_document_storage_path?: string | null
          id_document_url?: string | null
          in_person?: boolean | null
          instagram?: string
          last_name?: string
          linkedin?: string | null
          liveness_verified?: boolean | null
          phone?: string | null
          portfolio?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_storage_path?: string | null
          selfie_url?: string | null
          specialty?: string
          status?: string
          tiktok?: string | null
          updated_at?: string
          user_id?: string
          verification_photos_deleted_at?: string | null
          virtual?: boolean | null
        }
        Relationships: []
      }
      advisor_availability_breaks: {
        Row: {
          advisor_id: string
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          label: string | null
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          label?: string | null
          start_time: string
          updated_at?: string
        }
        Update: {
          advisor_id?: string
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          label?: string | null
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "advisor_availability_breaks_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      advisor_availability_windows: {
        Row: {
          advisor_id: string
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_virtual: boolean
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          is_virtual?: boolean
          start_time: string
          updated_at?: string
        }
        Update: {
          advisor_id?: string
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_virtual?: boolean
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "advisor_availability_windows_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      advisor_date_blocks: {
        Row: {
          advisor_id: string
          block_date: string
          created_at: string
          end_time: string
          id: string
          start_time: string
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          block_date: string
          created_at?: string
          end_time: string
          id?: string
          start_time: string
        }
        Update: {
          advisor_id?: string
          block_date?: string
          created_at?: string
          end_time?: string
          id?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "advisor_date_blocks_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      advisor_date_overrides: {
        Row: {
          advisor_id: string
          created_at: string
          end_time: string | null
          id: string
          is_available: boolean
          override_date: string
          start_time: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          created_at?: string
          end_time?: string | null
          id?: string
          is_available?: boolean
          override_date: string
          start_time?: string | null
          updated_at?: string
        }
        Update: {
          advisor_id?: string
          created_at?: string
          end_time?: string | null
          id?: string
          is_available?: boolean
          override_date?: string
          start_time?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "advisor_date_overrides_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      advisor_meeting_locations: {
        Row: {
          address: string
          advisor_id: string
          city: string | null
          created_at: string
          id: string
          is_active: boolean
          name: string
          notes: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          advisor_id: string
          city?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          address?: string
          advisor_id?: string
          city?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "advisor_meeting_locations_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      advisor_monthly_stats: {
        Row: {
          advisor_id: string
          completed_bookings: number
          created_at: string
          id: string
          month_year: string
          reduced_fee_unlocked: boolean
          unlocked_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          completed_bookings?: number
          created_at?: string
          id?: string
          month_year: string
          reduced_fee_unlocked?: boolean
          unlocked_at?: string | null
          updated_at?: string
        }
        Update: {
          advisor_id?: string
          completed_bookings?: number
          created_at?: string
          id?: string
          month_year?: string
          reduced_fee_unlocked?: boolean
          unlocked_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      advisor_payout_accounts: {
        Row: {
          advisor_id: string
          country: string
          created_at: string
          details_submitted: boolean
          payouts_enabled: boolean
          requirements_due: number
          stripe_account_id: string
          transfers_active: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          country: string
          created_at?: string
          details_submitted?: boolean
          payouts_enabled?: boolean
          requirements_due?: number
          stripe_account_id: string
          transfers_active?: boolean
          updated_at?: string
        }
        Update: {
          advisor_id?: string
          country?: string
          created_at?: string
          details_submitted?: boolean
          payouts_enabled?: boolean
          requirements_due?: number
          stripe_account_id?: string
          transfers_active?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "advisor_payout_accounts_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      advisor_profiles: {
        Row: {
          application_status: string
          availability_set: boolean | null
          bio: string | null
          created_at: string | null
          has_been_visible_before: boolean | null
          id: string
          is_listed: boolean
          is_published: boolean
          legal_accepted_at: string | null
          onboarding_completed_at: string | null
          onboarding_status: string
          portfolio_images: string[] | null
          price: number | null
          specialties: string[] | null
          status: string
          timezone: string | null
          updated_at: string | null
          user_id: string
          verification_completed_at: string | null
          years_experience: number | null
        }
        ComputedFields: never
        Insert: {
          application_status?: string
          availability_set?: boolean | null
          bio?: string | null
          created_at?: string | null
          has_been_visible_before?: boolean | null
          id?: string
          is_listed?: boolean
          is_published?: boolean
          legal_accepted_at?: string | null
          onboarding_completed_at?: string | null
          onboarding_status?: string
          portfolio_images?: string[] | null
          price?: number | null
          specialties?: string[] | null
          status?: string
          timezone?: string | null
          updated_at?: string | null
          user_id: string
          verification_completed_at?: string | null
          years_experience?: number | null
        }
        Update: {
          application_status?: string
          availability_set?: boolean | null
          bio?: string | null
          created_at?: string | null
          has_been_visible_before?: boolean | null
          id?: string
          is_listed?: boolean
          is_published?: boolean
          legal_accepted_at?: string | null
          onboarding_completed_at?: string | null
          onboarding_status?: string
          portfolio_images?: string[] | null
          price?: number | null
          specialties?: string[] | null
          status?: string
          timezone?: string | null
          updated_at?: string | null
          user_id?: string
          verification_completed_at?: string | null
          years_experience?: number | null
        }
        Relationships: []
      }
      advisor_reviews: {
        Row: {
          advisor_id: string
          booking_id: string
          client_id: string
          created_at: string
          id: string
          rating: number
          review_text: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          booking_id: string
          client_id: string
          created_at?: string
          id?: string
          rating: number
          review_text?: string | null
          updated_at?: string
        }
        Update: {
          advisor_id?: string
          booking_id?: string
          client_id?: string
          created_at?: string
          id?: string
          rating?: number
          review_text?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "advisor_reviews_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advisor_reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advisor_reviews_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      advisor_subscriptions: {
        Row: {
          advisor_id: string
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          past_due_since: string | null
          plan_id: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          past_due_since?: string | null
          plan_id: string
          status: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          advisor_id?: string
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          past_due_since?: string | null
          plan_id?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "advisor_subscriptions_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      advisor_verification_archive: {
        Row: {
          application_id: string
          archived_at: string
          archived_by: string | null
          id: string
          id_document_url: string | null
          selfie_url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          archived_at?: string
          archived_by?: string | null
          id?: string
          id_document_url?: string | null
          selfie_url?: string | null
          user_id: string
        }
        Update: {
          application_id?: string
          archived_at?: string
          archived_by?: string | null
          id?: string
          id_document_url?: string | null
          selfie_url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "advisor_verification_archive_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "advisor_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      availability_slots: {
        Row: {
          advisor_id: string
          created_at: string | null
          end_time: string
          id: string
          is_booked: boolean | null
          is_virtual: boolean | null
          start_time: string
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          created_at?: string | null
          end_time: string
          id?: string
          is_booked?: boolean | null
          is_virtual?: boolean | null
          start_time: string
        }
        Update: {
          advisor_id?: string
          created_at?: string | null
          end_time?: string
          id?: string
          is_booked?: boolean | null
          is_virtual?: boolean | null
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_slots_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_messages: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          message: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          message: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          message?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_messages_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_waitlist: {
        Row: {
          advisor_id: string | null
          created_at: string
          email: string
          id: string
          name: string | null
          note: string | null
          source: string
        }
        ComputedFields: never
        Insert: {
          advisor_id?: string | null
          created_at?: string
          email: string
          id?: string
          name?: string | null
          note?: string | null
          source?: string
        }
        Update: {
          advisor_id?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string | null
          note?: string | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_waitlist_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          advisor_id: string
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          client_confirmed_at: string | null
          client_id: string
          client_timezone: string | null
          completed_at: string | null
          corporate_details: Json | null
          created_at: string | null
          duration_hours: number
          id: string
          in_person_surcharge_cents: number
          is_corporate: boolean
          location_id: string | null
          location_snapshot: Json | null
          location_status: string
          meeting_type: string
          notes: string | null
          refund_amount_cents: number | null
          refund_id: string | null
          refund_percentage: number | null
          refund_processed_at: string | null
          refund_status: string | null
          reminder_1h_sent_at: string | null
          reminder_24h_sent_at: string | null
          review_request_sent_at: string | null
          slot_id: string
          status: string | null
          suggested_location: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_confirmed_at?: string | null
          client_id: string
          client_timezone?: string | null
          completed_at?: string | null
          corporate_details?: Json | null
          created_at?: string | null
          duration_hours?: number
          id?: string
          in_person_surcharge_cents?: number
          is_corporate?: boolean
          location_id?: string | null
          location_snapshot?: Json | null
          location_status?: string
          meeting_type?: string
          notes?: string | null
          refund_amount_cents?: number | null
          refund_id?: string | null
          refund_percentage?: number | null
          refund_processed_at?: string | null
          refund_status?: string | null
          reminder_1h_sent_at?: string | null
          reminder_24h_sent_at?: string | null
          review_request_sent_at?: string | null
          slot_id: string
          status?: string | null
          suggested_location?: Json | null
          updated_at?: string | null
        }
        Update: {
          advisor_id?: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_confirmed_at?: string | null
          client_id?: string
          client_timezone?: string | null
          completed_at?: string | null
          corporate_details?: Json | null
          created_at?: string | null
          duration_hours?: number
          id?: string
          in_person_surcharge_cents?: number
          is_corporate?: boolean
          location_id?: string | null
          location_snapshot?: Json | null
          location_status?: string
          meeting_type?: string
          notes?: string | null
          refund_amount_cents?: number | null
          refund_id?: string | null
          refund_percentage?: number | null
          refund_processed_at?: string | null
          refund_status?: string | null
          reminder_1h_sent_at?: string | null
          reminder_24h_sent_at?: string | null
          review_request_sent_at?: string | null
          slot_id?: string
          status?: string | null
          suggested_location?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "advisor_meeting_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "availability_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_feedback: {
        Row: {
          answer: string | null
          comment: string | null
          created_at: string
          id: string
          question: string | null
          rating: number
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          question?: string | null
          rating: number
          session_id?: string | null
        }
        Update: {
          answer?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          question?: string | null
          rating?: number
          session_id?: string | null
        }
        Relationships: []
      }
      concierge_logs: {
        Row: {
          created_at: string
          id: string
          question: string
          session_id: string | null
          signed_in: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          question: string
          session_id?: string | null
          signed_in?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          question?: string
          session_id?: string | null
          signed_in?: boolean
        }
        Relationships: []
      }
      concierge_profiles: {
        Row: {
          summary: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          summary?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          summary?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      disputes: {
        Row: {
          admin_notes: string | null
          booking_id: string
          created_at: string | null
          description: string | null
          id: string
          payment_id: string
          raised_by: string
          reason: string
          recording_url: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          booking_id: string
          created_at?: string | null
          description?: string | null
          id?: string
          payment_id: string
          raised_by: string
          reason: string
          recording_url?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string | null
        }
        Update: {
          admin_notes?: string | null
          booking_id?: string
          created_at?: string | null
          description?: string | null
          id?: string
          payment_id?: string
          raised_by?: string
          reason?: string
          recording_url?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "disputes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      featured_advisors: {
        Row: {
          advisor_id: string
          amount_paid: number | null
          created_at: string | null
          end_date: string
          id: string
          payment_status: string | null
          start_date: string
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          amount_paid?: number | null
          created_at?: string | null
          end_date: string
          id?: string
          payment_status?: string | null
          start_date?: string
        }
        Update: {
          advisor_id?: string
          amount_paid?: number | null
          created_at?: string | null
          end_date?: string
          id?: string
          payment_status?: string | null
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "featured_advisors_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lookbook_categories: {
        Row: {
          created_at: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      lookbook_items: {
        Row: {
          aspect_ratio: string
          category: string
          created_at: string
          description: string | null
          id: string
          image_url: string
          is_published: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aspect_ratio?: string
          category: string
          created_at?: string
          description?: string | null
          id?: string
          image_url: string
          is_published?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          aspect_ratio?: string
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string
          is_published?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          advisor_id: string
          advisor_payout: number | null
          amount: number
          booking_fee: number
          booking_id: string | null
          client_id: string
          created_at: string | null
          currency: string | null
          escrow_release_at: string | null
          escrow_status: string | null
          fee_percent: number | null
          id: string
          meeting_started_at: string | null
          platform_fee: number | null
          status: string | null
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          stripe_transfer_id: string | null
          tax_amount: number | null
          total_amount: number
          transfer_amount_cents: number | null
          transfer_currency: string | null
          transfer_error: string | null
          transfer_status: string | null
          transferred_at: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          advisor_payout?: number | null
          amount: number
          booking_fee?: number
          booking_id?: string | null
          client_id: string
          created_at?: string | null
          currency?: string | null
          escrow_release_at?: string | null
          escrow_status?: string | null
          fee_percent?: number | null
          id?: string
          meeting_started_at?: string | null
          platform_fee?: number | null
          status?: string | null
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_transfer_id?: string | null
          tax_amount?: number | null
          total_amount: number
          transfer_amount_cents?: number | null
          transfer_currency?: string | null
          transfer_error?: string | null
          transfer_status?: string | null
          transferred_at?: string | null
          updated_at?: string | null
        }
        Update: {
          advisor_id?: string
          advisor_payout?: number | null
          amount?: number
          booking_fee?: number
          booking_id?: string | null
          client_id?: string
          created_at?: string | null
          currency?: string | null
          escrow_release_at?: string | null
          escrow_status?: string | null
          fee_percent?: number | null
          id?: string
          meeting_started_at?: string | null
          platform_fee?: number | null
          status?: string | null
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_transfer_id?: string | null
          tax_amount?: number | null
          total_amount?: number
          transfer_amount_cents?: number | null
          transfer_currency?: string | null
          transfer_error?: string | null
          transfer_status?: string | null
          transferred_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      point_transactions: {
        Row: {
          action_type: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          points: number
          reference_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          points: number
          reference_id?: string | null
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          points?: number
          reference_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: string | null
          advisor_approved: boolean | null
          advisor_status: string | null
          avatar_url: string | null
          bio: string | null
          corporate_in_person_rate: number | null
          corporate_industries: string | null
          corporate_services: string[]
          corporate_starting_price: number | null
          corporate_virtual_rate: number | null
          created_at: string | null
          demo_availability_enabled: boolean | null
          email: string | null
          experience_years: number | null
          full_name: string | null
          id: string
          in_person_available: boolean | null
          in_person_surcharge: number
          instagram_url: string | null
          is_advisor: boolean | null
          is_demo: boolean
          languages: string[] | null
          location: string | null
          offers_corporate: boolean
          onboarding_acknowledged_at: string | null
          personal_philosophy: string | null
          portfolio_images: string[] | null
          portfolio_url: string | null
          price_per_session: number | null
          profile_photos: string[] | null
          rating: number | null
          referral_code: string | null
          referred_by: string | null
          review_count: number | null
          role: string
          session_duration: number | null
          specialty: string | null
          style_tags: string[] | null
          target_demographics: string[] | null
          terms_accepted_at: string | null
          timezone: string | null
          updated_at: string | null
          use_cases: string[] | null
          user_id: string | null
          verification_status: string | null
          verified: boolean | null
          virtual_available: boolean | null
        }
        ComputedFields: never
        Insert: {
          account_type?: string | null
          advisor_approved?: boolean | null
          advisor_status?: string | null
          avatar_url?: string | null
          bio?: string | null
          corporate_in_person_rate?: number | null
          corporate_industries?: string | null
          corporate_services?: string[]
          corporate_starting_price?: number | null
          corporate_virtual_rate?: number | null
          created_at?: string | null
          demo_availability_enabled?: boolean | null
          email?: string | null
          experience_years?: number | null
          full_name?: string | null
          id?: string
          in_person_available?: boolean | null
          in_person_surcharge?: number
          instagram_url?: string | null
          is_advisor?: boolean | null
          is_demo?: boolean
          languages?: string[] | null
          location?: string | null
          offers_corporate?: boolean
          onboarding_acknowledged_at?: string | null
          personal_philosophy?: string | null
          portfolio_images?: string[] | null
          portfolio_url?: string | null
          price_per_session?: number | null
          profile_photos?: string[] | null
          rating?: number | null
          referral_code?: string | null
          referred_by?: string | null
          review_count?: number | null
          role?: string
          session_duration?: number | null
          specialty?: string | null
          style_tags?: string[] | null
          target_demographics?: string[] | null
          terms_accepted_at?: string | null
          timezone?: string | null
          updated_at?: string | null
          use_cases?: string[] | null
          user_id?: string | null
          verification_status?: string | null
          verified?: boolean | null
          virtual_available?: boolean | null
        }
        Update: {
          account_type?: string | null
          advisor_approved?: boolean | null
          advisor_status?: string | null
          avatar_url?: string | null
          bio?: string | null
          corporate_in_person_rate?: number | null
          corporate_industries?: string | null
          corporate_services?: string[]
          corporate_starting_price?: number | null
          corporate_virtual_rate?: number | null
          created_at?: string | null
          demo_availability_enabled?: boolean | null
          email?: string | null
          experience_years?: number | null
          full_name?: string | null
          id?: string
          in_person_available?: boolean | null
          in_person_surcharge?: number
          instagram_url?: string | null
          is_advisor?: boolean | null
          is_demo?: boolean
          languages?: string[] | null
          location?: string | null
          offers_corporate?: boolean
          onboarding_acknowledged_at?: string | null
          personal_philosophy?: string | null
          portfolio_images?: string[] | null
          portfolio_url?: string | null
          price_per_session?: number | null
          profile_photos?: string[] | null
          rating?: number | null
          referral_code?: string | null
          referred_by?: string | null
          review_count?: number | null
          role?: string
          session_duration?: number | null
          specialty?: string | null
          style_tags?: string[] | null
          target_demographics?: string[] | null
          terms_accepted_at?: string | null
          timezone?: string | null
          updated_at?: string | null
          use_cases?: string[] | null
          user_id?: string | null
          verification_status?: string | null
          verified?: boolean | null
          virtual_available?: boolean | null
        }
        Relationships: []
      }
      referrals: {
        Row: {
          booking_completed_at: string | null
          created_at: string
          id: string
          points_awarded: boolean
          referral_code: string
          referred_user_id: string
          referrer_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_completed_at?: string | null
          created_at?: string
          id?: string
          points_awarded?: boolean
          referral_code: string
          referred_user_id: string
          referrer_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          booking_completed_at?: string | null
          created_at?: string
          id?: string
          points_awarded?: boolean
          referral_code?: string
          referred_user_id?: string
          referrer_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      refund_events: {
        Row: {
          actor_user_id: string | null
          amount_cents: number | null
          booking_id: string
          created_at: string
          details: Json | null
          event_type: string
          id: string
          percentage: number | null
          stripe_reference: string | null
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          amount_cents?: number | null
          booking_id: string
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          percentage?: number | null
          stripe_reference?: string | null
        }
        Update: {
          actor_user_id?: string | null
          amount_cents?: number | null
          booking_id?: string
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          percentage?: number | null
          stripe_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "refund_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_settings: {
        Row: {
          description: string | null
          id: string
          setting_key: string
          setting_value: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          setting_key: string
          setting_value: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      site_credits_log: {
        Row: {
          action_type: string
          amount_cents: number
          balance_after_cents: number
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          amount_cents: number
          balance_after_cents: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          user_id: string
        }
        Update: {
          action_type?: string
          amount_cents?: number
          balance_after_cents?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      user_rewards: {
        Row: {
          created_at: string
          credit_expires_at: string | null
          current_tier: string
          id: string
          lifetime_points: number
          points_to_next_tier: number
          site_credit_cents: number
          tier_upgraded_at: string | null
          total_points: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credit_expires_at?: string | null
          current_tier?: string
          id?: string
          lifetime_points?: number
          points_to_next_tier?: number
          site_credit_cents?: number
          tier_upgraded_at?: string | null
          total_points?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credit_expires_at?: string | null
          current_tier?: string
          id?: string
          lifetime_points?: number
          points_to_next_tier?: number
          site_credit_cents?: number
          tier_upgraded_at?: string | null
          total_points?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      video_sessions: {
        Row: {
          booking_id: string | null
          created_at: string | null
          duration_minutes: number | null
          ended_at: string | null
          id: string
          provider: string
          recording_status: string | null
          recording_url: string | null
          room_name: string
          room_url: string
          started_at: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string | null
          duration_minutes?: number | null
          ended_at?: string | null
          id?: string
          provider?: string
          recording_status?: string | null
          recording_url?: string | null
          room_name: string
          room_url: string
          started_at?: string | null
        }
        Update: {
          booking_id?: string | null
          created_at?: string | null
          duration_minutes?: number | null
          ended_at?: string | null
          id?: string
          provider?: string
          recording_status?: string | null
          recording_url?: string | null
          room_name?: string
          room_url?: string
          started_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "video_sessions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      withdrawal_requests: {
        Row: {
          admin_notes: string | null
          advisor_id: string
          amount: number
          created_at: string
          id: string
          payment_details: Json | null
          payment_method: string | null
          processed_at: string | null
          processed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          advisor_id: string
          amount: number
          created_at?: string
          id?: string
          payment_details?: Json | null
          payment_method?: string | null
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          advisor_id?: string
          amount?: number
          created_at?: string
          id?: string
          payment_details?: Json | null
          payment_method?: string | null
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "withdrawal_requests_advisor_id_fkey"
            columns: ["advisor_id"]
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
      admin_override_refund: {
        Args: {
          p_booking_id: string
          p_new_percentage: number
          p_note?: string
        }
        Returns: undefined
      }
      advisor_respond_booking: {
        Args: { p_action: string; p_booking_id: string }
        Returns: undefined
      }
      award_client_points: {
        Args: {
          _action_type: string
          _created_by?: string
          _description?: string
          _points: number
          _reference_id?: string
          _user_id: string
        }
        Returns: undefined
      }
      book_slot:
        | {
            Args: {
              p_advisor_id: string
              p_client_user_id: string
              p_end_time: string
              p_is_virtual?: boolean
              p_start_time: string
            }
            Returns: {
              booking_id: string
              slot_id: string
            }[]
          }
        | {
            Args: {
              p_advisor_id: string
              p_client_user_id: string
              p_end_time: string
              p_is_virtual?: boolean
              p_location_id?: string
              p_meeting_type?: string
              p_start_time: string
              p_suggested_location?: Json
              p_surcharge_cents?: number
            }
            Returns: {
              booking_id: string
              slot_id: string
            }[]
          }
      calculate_refund: {
        Args: { p_booking_id: string; p_canceller: string }
        Returns: {
          amount_cents: number
          percentage: number
          reason: string
          total_cents: number
        }[]
      }
      can_leave_review: {
        Args: { _booking_id: string; _user_id: string }
        Returns: boolean
      }
      can_open_dispute: {
        Args: { p_booking_id: string; p_payment_id: string }
        Returns: boolean
      }
      cancel_booking: {
        Args: { p_booking_id: string; p_reason?: string }
        Returns: undefined
      }
      cancel_booking_with_refund: {
        Args: { p_booking_id: string; p_reason?: string }
        Returns: {
          booking_id: string
          canceller: string
          refund_amount_cents: number
          refund_percentage: number
          total_cents: number
        }[]
      }
      client_confirm_session: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      complete_due_bookings: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      confirm_paid_booking: {
        Args: { p_booking_id: string; p_client_id: string }
        Returns: undefined
      }
      contains_profanity: { Args: { p_text: string }; Returns: boolean }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      generate_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_active_published_advisors: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          bio: string
          experience_years: number
          full_name: string
          id: string
          in_person_available: boolean
          location: string
          portfolio_images: string[]
          price: number
          rating: number
          review_count: number
          specialty: string
          user_id: string
          verified: boolean
          virtual_available: boolean
        }[]
      }
      get_advisor_monthly_stats: {
        Args: { advisor_profile_id: string }
        Returns: {
          bookings_until_reduced: number
          completed_bookings: number
          reduced_fee_unlocked: boolean
        }[]
      }
      get_advisor_open_dates: {
        Args: {
          p_advisor_id: string
          p_client_tz?: string
          p_duration_minutes?: number
        }
        Returns: {
          open_date: string
        }[]
      }
      get_advisor_popularity_ranks: {
        Args: Record<PropertyKey, never>
        Returns: {
          advisor_id: string
          popularity_rank: number
        }[]
      }
      get_advisor_public_profile: {
        Args: { advisor_profile_id: string }
        Returns: {
          avatar_url: string
          bio: string
          experience_years: number
          full_name: string
          id: string
          in_person_available: boolean
          in_person_surcharge: number
          instagram_url: string
          languages: string[]
          location: string
          personal_philosophy: string
          portfolio_images: string[]
          portfolio_url: string
          price_per_session: number
          rating: number
          review_count: number
          session_duration: number
          specialty: string
          style_tags: string[]
          target_demographics: string[]
          verified: boolean
          virtual_available: boolean
        }[]
      }
      get_advisor_reviews: {
        Args: { p_advisor_id: string; p_limit?: number }
        Returns: {
          created_at: string
          id: string
          rating: number
          review_text: string
          reviewer_avatar_url: string
          reviewer_first_name: string
        }[]
      }
      get_advisors_accepting_bookings: {
        Args: Record<PropertyKey, never>
        Returns: {
          advisor_id: string
        }[]
      }
      get_all_advisor_profiles_including_demo: {
        Args: Record<PropertyKey, never>
        Returns: {
          advisor_approved: boolean
          avatar_url: string
          bio: string
          experience_years: number
          full_name: string
          id: string
          in_person_available: boolean
          instagram_url: string
          is_advisor: boolean
          is_demo: boolean
          languages: string[]
          location: string
          personal_philosophy: string
          portfolio_images: string[]
          portfolio_url: string
          price_per_session: number
          rating: number
          review_count: number
          session_duration: number
          specialty: string
          style_tags: string[]
          target_demographics: string[]
          verified: boolean
          virtual_available: boolean
        }[]
      }
      get_available_booking_slots: {
        Args: {
          p_advisor_id: string
          p_buffer_minutes?: number
          p_date: string
          p_duration_minutes?: number
        }
        Returns: {
          is_virtual: boolean
          slot_end: string
          slot_start: string
        }[]
      }
      get_client_rewards_summary: {
        Args: { _user_id: string }
        Returns: {
          credit_expires_at: string
          current_tier: string
          lifetime_points: number
          next_tier: string
          next_tier_credit_cents: number
          points_to_next_tier: number
          site_credit_cents: number
          total_points: number
        }[]
      }
      get_corporate_booking_info: {
        Args: { p_advisor_id: string }
        Returns: {
          in_person_rate: number
          virtual_rate: number
        }[]
      }
      get_corporate_full_day: {
        Args: { p_advisor_id: string; p_date: string }
        Returns: {
          day_end: string
          day_start: string
        }[]
      }
      get_due_advisor_transfers: {
        Args: { p_limit?: number }
        Returns: {
          advisor_id: string
          advisor_payout: number
          amount: number
          booking_id: string
          payment_id: string
          stripe_account_id: string
          stripe_payment_intent_id: string
        }[]
      }
      get_pro_advisor_ids: {
        Args: Record<PropertyKey, never>
        Returns: {
          advisor_id: string
        }[]
      }
      get_public_advisor_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          advisor_approved: boolean
          avatar_url: string
          bio: string
          experience_years: number
          full_name: string
          id: string
          in_person_available: boolean
          instagram_url: string
          is_demo: boolean
          languages: string[]
          location: string
          personal_philosophy: string
          portfolio_url: string
          price_per_session: number
          rating: number
          review_count: number
          specialty: string
          style_tags: string[]
          target_demographics: string[]
          verified: boolean
          virtual_available: boolean
        }[]
      }
      get_public_corporate_advisors: {
        Args: Record<PropertyKey, never>
        Returns: {
          corporate_industries: string
          corporate_services: string[]
          id: string
          offers_on_site: boolean
          offers_virtual: boolean
        }[]
      }
      get_public_featured_advisors: {
        Args: Record<PropertyKey, never>
        Returns: {
          advisor_id: string
          created_at: string
          end_date: string
          id: string
          start_date: string
        }[]
      }
      get_reviewed_booking_ids: {
        Args: { p_booking_ids: string[] }
        Returns: {
          booking_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_allowed_image_object: {
        Args: { p_metadata: Json; p_name: string }
        Returns: boolean
      }
      is_bookable_time: {
        Args: { p_advisor_id: string; p_end_time: string; p_start_time: string }
        Returns: boolean
      }
      is_booking_participant: {
        Args: { _booking_id: string; _user_id: string }
        Returns: boolean
      }
      is_public_bookable_in_person_advisor: {
        Args: { _advisor_id: string }
        Returns: boolean
      }
      is_service_role_request: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_slot_available: {
        Args: { p_advisor_id: string; p_end_time: string; p_start_time: string }
        Returns: boolean
      }
      mark_refund_result: {
        Args: {
          p_booking_id: string
          p_details?: Json
          p_refund_id?: string
          p_status: string
        }
        Returns: undefined
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      purge_old_concierge_data: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      redeem_site_credits: {
        Args: { _amount_cents: number; _description?: string; _user_id: string }
        Returns: number
      }
      respond_location_proposal: {
        Args: { p_action: string; p_booking_id: string; p_location_id?: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "moderator"
        | "user"
        | "client"
        | "advisor_applicant"
        | "advisor_active"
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
      app_role: [
        "admin",
        "moderator",
        "user",
        "client",
        "advisor_applicant",
        "advisor_active",
      ],
    },
  },
} as const
