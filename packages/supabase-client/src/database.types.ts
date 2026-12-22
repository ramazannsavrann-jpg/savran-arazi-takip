
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admin_audit_log": {
                  Row: {
                    "action": string,"admin_id": string | null,"created_at": string,"details": NonNullable<Json>,"id": number,"target_id": string | null,"target_table": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"admin_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"target_id"?: string | null,"target_table": string
                  }
                  Update: {
                    "action"?: string,"admin_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"target_id"?: string | null,"target_table"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_audit_log_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"app_settings": {
                  Row: {
                    "auto_approve_dealers": boolean,"id": boolean,"subscriptions_enforced": boolean,"subscriptions_enforced_from": string | null,"trial_days": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auto_approve_dealers"?: boolean,"id"?: boolean,"subscriptions_enforced"?: boolean,"subscriptions_enforced_from"?: string | null,"trial_days"?: number,"updated_at"?: string
                  }
                  Update: {
                    "auto_approve_dealers"?: boolean,"id"?: boolean,"subscriptions_enforced"?: boolean,"subscriptions_enforced_from"?: string | null,"trial_days"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"dealer_invitations": {
                  Row: {
                    "created_at": string,"dealer_id": string,"expires_at": string,"id": string,"invited_by": string,"responded_at": string | null,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dealer_id": string,"expires_at"?: string,"id"?: string,"invited_by": string,"responded_at"?: string | null,"status"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"dealer_id"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string,"responded_at"?: string | null,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dealer_invitations_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dealer_invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dealer_invitations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"dealer_members": {
                  Row: {
                    "added_by": string | null,"created_at": string,"dealer_id": string,"is_active": boolean,"partner_since": string | null,"removed_at": string | null,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_by"?: string | null,"created_at"?: string,"dealer_id": string,"is_active"?: boolean,"partner_since"?: string | null,"removed_at"?: string | null,"role": string,"user_id": string
                  }
                  Update: {
                    "added_by"?: string | null,"created_at"?: string,"dealer_id"?: string,"is_active"?: boolean,"partner_since"?: string | null,"removed_at"?: string | null,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dealer_members_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dealer_members_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dealer_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"dealer_subscriptions": {
                  Row: {
                    "amount_try": number | null,"created_at": string,"created_by": string | null,"dealer_id": string,"ends_on": string,"id": string,"kind": string,"note": string | null,"starts_on": string,"store": string | null,"store_transaction_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_try"?: number | null,"created_at"?: string,"created_by"?: string | null,"dealer_id": string,"ends_on": string,"id"?: string,"kind": string,"note"?: string | null,"starts_on": string,"store"?: string | null,"store_transaction_id"?: string | null
                  }
                  Update: {
                    "amount_try"?: number | null,"created_at"?: string,"created_by"?: string | null,"dealer_id"?: string,"ends_on"?: string,"id"?: string,"kind"?: string,"note"?: string | null,"starts_on"?: string,"store"?: string | null,"store_transaction_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "dealer_subscriptions_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dealer_subscriptions_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                },"dealers": {
                  Row: {
                    "city": string | null,"country": string,"created_at": string,"created_by": string | null,"district": string | null,"id": string,"kind": string,"name": string,"phone": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": string,"updated_at": string,"visit_color_long": string,"visit_color_never": string,"visit_color_recent": string,"visit_color_warn": string,"visit_recent_days": number,"visit_warn_days": number
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"country"?: string,"created_at"?: string,"created_by"?: string | null,"district"?: string | null,"id"?: string,"kind"?: string,"name": string,"phone"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string,"updated_at"?: string,"visit_color_long"?: string,"visit_color_never"?: string,"visit_color_recent"?: string,"visit_color_warn"?: string,"visit_recent_days"?: number,"visit_warn_days"?: number
                  }
                  Update: {
                    "city"?: string | null,"country"?: string,"created_at"?: string,"created_by"?: string | null,"district"?: string | null,"id"?: string,"kind"?: string,"name"?: string,"phone"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string,"updated_at"?: string,"visit_color_long"?: string,"visit_color_never"?: string,"visit_color_recent"?: string,"visit_color_warn"?: string,"visit_recent_days"?: number,"visit_warn_days"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "dealers_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dealers_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"farmer_links": {
                  Row: {
                    "dealer_id": string,"farmer_id": string,"linked_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dealer_id": string,"farmer_id": string,"linked_at"?: string,"user_id": string
                  }
                  Update: {
                    "dealer_id"?: string,"farmer_id"?: string,"linked_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "farmer_links_farmer_id_dealer_id_fkey"
      columns: ["farmer_id","dealer_id"]
isOneToOne: false
      referencedRelation: "farmers"
      referencedColumns: ["id","dealer_id"]
    },{
      foreignKeyName: "farmer_links_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"farmers": {
                  Row: {
                    "created_at": string,"created_by": string | null,"dealer_id": string,"district": string | null,"full_name": string,"id": string,"inactive_at": string | null,"phone": string,"phone_key": string | null,"search_name": string | null,"updated_at": string,"village": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"dealer_id": string,"district"?: string | null,"full_name": string,"id"?: string,"inactive_at"?: string | null,"phone": string,"phone_key"?: string | null,"search_name"?: string | null,"updated_at"?: string,"village"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"dealer_id"?: string,"district"?: string | null,"full_name"?: string,"id"?: string,"inactive_at"?: string | null,"phone"?: string,"phone_key"?: string | null,"search_name"?: string | null,"updated_at"?: string,"village"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "farmers_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "farmers_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                },"fertilization_plans": {
                  Row: {
                    "cancelled_at": string | null,"cancelled_by": string | null,"created_at": string,"created_by": string | null,"crop": string | null,"dealer_id": string,"farmer_id": string | null,"field_id": string | null,"guest_name": string | null,"id": string,"request_id": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancelled_at"?: string | null,"cancelled_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"crop"?: string | null,"dealer_id": string,"farmer_id"?: string | null,"field_id"?: string | null,"guest_name"?: string | null,"id"?: string,"request_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "cancelled_at"?: string | null,"cancelled_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"crop"?: string | null,"dealer_id"?: string,"farmer_id"?: string | null,"field_id"?: string | null,"guest_name"?: string | null,"id"?: string,"request_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fertilization_plans_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fertilization_plans_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fertilization_plans_field_id_farmer_id_dealer_id_fkey"
      columns: ["field_id","farmer_id","dealer_id"]
isOneToOne: false
      referencedRelation: "fields"
      referencedColumns: ["id","farmer_id","dealer_id"]
    }
                  ]
                },"fields": {
                  Row: {
                    "area_decare": number | null,"created_at": string,"created_by": string | null,"crop": string | null,"dealer_id": string,"farmer_id": string,"id": string,"latitude": number | null,"location_accuracy_m": number | null,"location_set_at": string | null,"location_set_by": string | null,"longitude": number | null,"name": string,"notes": string | null,"planted_on": string | null,"updated_at": string,"variety": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "area_decare"?: number | null,"created_at"?: string,"created_by"?: string | null,"crop"?: string | null,"dealer_id": string,"farmer_id": string,"id"?: string,"latitude"?: number | null,"location_accuracy_m"?: number | null,"location_set_at"?: string | null,"location_set_by"?: string | null,"longitude"?: number | null,"name": string,"notes"?: string | null,"planted_on"?: string | null,"updated_at"?: string,"variety"?: string | null
                  }
                  Update: {
                    "area_decare"?: number | null,"created_at"?: string,"created_by"?: string | null,"crop"?: string | null,"dealer_id"?: string,"farmer_id"?: string,"id"?: string,"latitude"?: number | null,"location_accuracy_m"?: number | null,"location_set_at"?: string | null,"location_set_by"?: string | null,"longitude"?: number | null,"name"?: string,"notes"?: string | null,"planted_on"?: string | null,"updated_at"?: string,"variety"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fields_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fields_farmer_id_dealer_id_fkey"
      columns: ["farmer_id","dealer_id"]
isOneToOne: false
      referencedRelation: "farmers"
      referencedColumns: ["id","dealer_id"]
    },{
      foreignKeyName: "fields_location_set_by_fkey"
      columns: ["location_set_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"link_code_attempts": {
                  Row: {
                    "attempted_at": string,"id": number,"succeeded": boolean,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempted_at"?: string,"id"?: never,"succeeded": boolean,"user_id": string
                  }
                  Update: {
                    "attempted_at"?: string,"id"?: never,"succeeded"?: boolean,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "link_code_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"link_codes": {
                  Row: {
                    "code_hash": string,"created_at": string,"created_by": string | null,"dealer_id": string,"expires_at": string,"farmer_id": string,"id": string,"used_at": string | null,"used_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code_hash": string,"created_at"?: string,"created_by"?: string | null,"dealer_id": string,"expires_at": string,"farmer_id": string,"id"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Update: {
                    "code_hash"?: string,"created_at"?: string,"created_by"?: string | null,"dealer_id"?: string,"expires_at"?: string,"farmer_id"?: string,"id"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "link_codes_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "link_codes_farmer_id_dealer_id_fkey"
      columns: ["farmer_id","dealer_id"]
isOneToOne: false
      referencedRelation: "farmers"
      referencedColumns: ["id","dealer_id"]
    },{
      foreignKeyName: "link_codes_used_by_fkey"
      columns: ["used_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "attempts": number,"body": string,"claimed_until": string | null,"created_at": string,"dealer_id": string | null,"id": string,"idempotency_key": string,"kind": string,"last_error": string | null,"plan_id": string | null,"read_at": string | null,"sent_at": string | null,"title": string,"user_id": string,"version_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"body": string,"claimed_until"?: string | null,"created_at"?: string,"dealer_id"?: string | null,"id"?: string,"idempotency_key": string,"kind": string,"last_error"?: string | null,"plan_id"?: string | null,"read_at"?: string | null,"sent_at"?: string | null,"title": string,"user_id": string,"version_id"?: string | null
                  }
                  Update: {
                    "attempts"?: number,"body"?: string,"claimed_until"?: string | null,"created_at"?: string,"dealer_id"?: string | null,"id"?: string,"idempotency_key"?: string,"kind"?: string,"last_error"?: string | null,"plan_id"?: string | null,"read_at"?: string | null,"sent_at"?: string | null,"title"?: string,"user_id"?: string,"version_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "fertilization_plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_version_id_fkey"
      columns: ["version_id"]
isOneToOne: false
      referencedRelation: "plan_versions"
      referencedColumns: ["id"]
    }
                  ]
                },"pesticide_cards": {
                  Row: {
                    "active_ingredient": string,"beneficial_aphidius": string | null,"beneficial_aphidius_wait": number | null,"beneficial_nesidiocoris": string | null,"beneficial_nesidiocoris_wait": number | null,"beneficial_orius": string | null,"beneficial_orius_wait": number | null,"beneficial_persimilis": string | null,"beneficial_persimilis_wait": number | null,"beneficial_swirskii": string | null,"beneficial_swirskii_wait": number | null,"bumblebee_days": number | null,"bumblebee_kind": string | null,"bumblebee_warning": string | null,"crop": string,"crop_group": string | null,"harvest_max": number | null,"harvest_min": number | null,"harvest_missing": boolean,"harvest_texts": (string)[],"id": number,"pests": (string)[],"registration_id": number,"search_text": string,"trade_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_ingredient"?: string,"beneficial_aphidius"?: string | null,"beneficial_aphidius_wait"?: number | null,"beneficial_nesidiocoris"?: string | null,"beneficial_nesidiocoris_wait"?: number | null,"beneficial_orius"?: string | null,"beneficial_orius_wait"?: number | null,"beneficial_persimilis"?: string | null,"beneficial_persimilis_wait"?: number | null,"beneficial_swirskii"?: string | null,"beneficial_swirskii_wait"?: number | null,"bumblebee_days"?: number | null,"bumblebee_kind"?: string | null,"bumblebee_warning"?: string | null,"crop": string,"crop_group"?: string | null,"harvest_max"?: number | null,"harvest_min"?: number | null,"harvest_missing"?: boolean,"harvest_texts"?: (string)[],"id"?: never,"pests"?: (string)[],"registration_id": number,"search_text": string,"trade_name": string
                  }
                  Update: {
                    "active_ingredient"?: string,"beneficial_aphidius"?: string | null,"beneficial_aphidius_wait"?: number | null,"beneficial_nesidiocoris"?: string | null,"beneficial_nesidiocoris_wait"?: number | null,"beneficial_orius"?: string | null,"beneficial_orius_wait"?: number | null,"beneficial_persimilis"?: string | null,"beneficial_persimilis_wait"?: number | null,"beneficial_swirskii"?: string | null,"beneficial_swirskii_wait"?: number | null,"bumblebee_days"?: number | null,"bumblebee_kind"?: string | null,"bumblebee_warning"?: string | null,"crop"?: string,"crop_group"?: string | null,"harvest_max"?: number | null,"harvest_min"?: number | null,"harvest_missing"?: boolean,"harvest_texts"?: (string)[],"id"?: never,"pests"?: (string)[],"registration_id"?: number,"search_text"?: string,"trade_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"pesticide_dataset": {
                  Row: {
                    "bumblebee_count": number,"card_count": number,"id": boolean,"loaded_at": string,"source_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bumblebee_count": number,"card_count": number,"id"?: boolean,"loaded_at"?: string,"source_date": string
                  }
                  Update: {
                    "bumblebee_count"?: number,"card_count"?: number,"id"?: boolean,"loaded_at"?: string,"source_date"?: string
                  }
                  Relationships: [
                    
                  ]
                },"plan_items": {
                  Row: {
                    "brand": string | null,"created_at": string,"dealer_id": string,"dose_per_decare": number,"id": string,"position": number,"product_category": string | null,"product_formula": string | null,"product_id": string | null,"product_name": string,"stage_id": string,"unit": string,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "brand"?: string | null,"created_at"?: string,"dealer_id": string,"dose_per_decare": number,"id"?: string,"position"?: number,"product_category"?: string | null,"product_formula"?: string | null,"product_id"?: string | null,"product_name": string,"stage_id": string,"unit": string,"version_id": string
                  }
                  Update: {
                    "brand"?: string | null,"created_at"?: string,"dealer_id"?: string,"dose_per_decare"?: number,"id"?: string,"position"?: number,"product_category"?: string | null,"product_formula"?: string | null,"product_id"?: string | null,"product_name"?: string,"stage_id"?: string,"unit"?: string,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_items_stage_id_version_id_dealer_id_fkey"
      columns: ["stage_id","version_id","dealer_id"]
isOneToOne: false
      referencedRelation: "plan_stages"
      referencedColumns: ["id","version_id","dealer_id"]
    }
                  ]
                },"plan_shares": {
                  Row: {
                    "channel": string,"dealer_id": string,"id": string,"plan_id": string,"shared_at": string,"shared_by": string | null,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel": string,"dealer_id": string,"id"?: string,"plan_id": string,"shared_at"?: string,"shared_by"?: string | null,"version_id": string
                  }
                  Update: {
                    "channel"?: string,"dealer_id"?: string,"id"?: string,"plan_id"?: string,"shared_at"?: string,"shared_by"?: string | null,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_shares_shared_by_fkey"
      columns: ["shared_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_shares_version_id_plan_id_dealer_id_fkey"
      columns: ["version_id","plan_id","dealer_id"]
isOneToOne: false
      referencedRelation: "plan_versions"
      referencedColumns: ["id","plan_id","dealer_id"]
    }
                  ]
                },"plan_stages": {
                  Row: {
                    "created_at": string,"dealer_id": string,"id": string,"stage_no": number,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dealer_id": string,"id"?: string,"stage_no": number,"version_id": string
                  }
                  Update: {
                    "created_at"?: string,"dealer_id"?: string,"id"?: string,"stage_no"?: number,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_stages_version_id_dealer_id_fkey"
      columns: ["version_id","dealer_id"]
isOneToOne: false
      referencedRelation: "plan_versions"
      referencedColumns: ["id","dealer_id"]
    }
                  ]
                },"plan_versions": {
                  Row: {
                    "created_at": string,"created_by": string | null,"dealer_id": string,"id": string,"locked_at": string | null,"note": string | null,"plan_id": string,"sent_at": string | null,"updated_at": string,"version_no": number,"whatsapp_shared_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"dealer_id": string,"id"?: string,"locked_at"?: string | null,"note"?: string | null,"plan_id": string,"sent_at"?: string | null,"updated_at"?: string,"version_no": number,"whatsapp_shared_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"dealer_id"?: string,"id"?: string,"locked_at"?: string | null,"note"?: string | null,"plan_id"?: string,"sent_at"?: string | null,"updated_at"?: string,"version_no"?: number,"whatsapp_shared_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_versions_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_versions_plan_id_dealer_id_fkey"
      columns: ["plan_id","dealer_id"]
isOneToOne: false
      referencedRelation: "fertilization_plans"
      referencedColumns: ["id","dealer_id"]
    }
                  ]
                },"platform_admins": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "platform_admins_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "aliases": (string)[],"category": string,"created_at": string,"created_by": string | null,"dealer_id": string | null,"default_unit": string,"display_name": string,"formula": string | null,"id": string,"is_active": boolean,"search_text": string | null,"sort_order": number,"sponsor_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aliases"?: (string)[],"category": string,"created_at"?: string,"created_by"?: string | null,"dealer_id"?: string | null,"default_unit"?: string,"display_name": string,"formula"?: string | null,"id"?: string,"is_active"?: boolean,"search_text"?: string | null,"sort_order"?: number,"sponsor_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "aliases"?: (string)[],"category"?: string,"created_at"?: string,"created_by"?: string | null,"dealer_id"?: string | null,"default_unit"?: string,"display_name"?: string,"formula"?: string | null,"id"?: string,"is_active"?: boolean,"search_text"?: string | null,"sort_order"?: number,"sponsor_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_sponsor_id_fkey"
      columns: ["sponsor_id"]
isOneToOne: false
      referencedRelation: "sponsors"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"frequent_days": number,"frequent_limit": number,"full_name": string | null,"id": string,"member_no": string,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"frequent_days"?: number,"frequent_limit"?: number,"full_name"?: string | null,"id": string,"member_no"?: string,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"frequent_days"?: number,"frequent_limit"?: number,"full_name"?: string | null,"id"?: string,"member_no"?: string,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_tokens": {
                  Row: {
                    "created_at": string,"disabled_at": string | null,"id": string,"last_seen_at": string,"platform": string,"token": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"disabled_at"?: string | null,"id"?: string,"last_seen_at"?: string,"platform": string,"token": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"disabled_at"?: string | null,"id"?: string,"last_seen_at"?: string,"platform"?: string,"token"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"sale_seasons": {
                  Row: {
                    "created_at": string,"currency": string,"ends_on": string,"id": string,"name": string,"owner_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"ends_on": string,"id"?: string,"name": string,"owner_id"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"ends_on"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sale_seasons_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"sales": {
                  Row: {
                    "channel": string,"commission_pct": number,"created_at": string,"id": string,"owner_id": string,"quantity": number,"season_id": string,"sold_on": string,"unit": string,"unit_price": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel": string,"commission_pct"?: number,"created_at"?: string,"id"?: string,"owner_id"?: string,"quantity": number,"season_id": string,"sold_on": string,"unit": string,"unit_price": number,"updated_at"?: string
                  }
                  Update: {
                    "channel"?: string,"commission_pct"?: number,"created_at"?: string,"id"?: string,"owner_id"?: string,"quantity"?: number,"season_id"?: string,"sold_on"?: string,"unit"?: string,"unit_price"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sales_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sales_season_owner_fk"
      columns: ["season_id","owner_id"]
isOneToOne: false
      referencedRelation: "sale_seasons"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"seasons": {
                  Row: {
                    "created_at": string,"created_by": string | null,"crop": string | null,"dealer_id": string,"ended_on": string | null,"field_id": string,"id": string,"name": string,"started_on": string | null,"updated_at": string,"variety": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"crop"?: string | null,"dealer_id": string,"ended_on"?: string | null,"field_id": string,"id"?: string,"name": string,"started_on"?: string | null,"updated_at"?: string,"variety"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"crop"?: string | null,"dealer_id"?: string,"ended_on"?: string | null,"field_id"?: string,"id"?: string,"name"?: string,"started_on"?: string | null,"updated_at"?: string,"variety"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "seasons_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "seasons_field_id_dealer_id_fkey"
      columns: ["field_id","dealer_id"]
isOneToOne: false
      referencedRelation: "fields"
      referencedColumns: ["id","dealer_id"]
    }
                  ]
                },"sponsors": {
                  Row: {
                    "countries": (string)[],"created_at": string,"created_by": string | null,"id": string,"is_active": boolean,"name": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "countries"?: (string)[],"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "countries"?: (string)[],"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sponsors_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"store_subscriptions": {
                  Row: {
                    "auto_renew": boolean,"checked_at": string,"created_at": string,"dealer_id": string,"expires_at": string,"id": string,"kind": string,"original_id": string,"product_id": string,"revoked": boolean,"sandbox": boolean,"store": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auto_renew"?: boolean,"checked_at"?: string,"created_at"?: string,"dealer_id": string,"expires_at": string,"id"?: string,"kind": string,"original_id": string,"product_id": string,"revoked"?: boolean,"sandbox"?: boolean,"store": string
                  }
                  Update: {
                    "auto_renew"?: boolean,"checked_at"?: string,"created_at"?: string,"dealer_id"?: string,"expires_at"?: string,"id"?: string,"kind"?: string,"original_id"?: string,"product_id"?: string,"revoked"?: boolean,"sandbox"?: boolean,"store"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "store_subscriptions_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                },"visits": {
                  Row: {
                    "created_at": string,"dealer_id": string,"field_id": string,"id": string,"note": string | null,"visited_at": string,"visited_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dealer_id": string,"field_id": string,"id"?: string,"note"?: string | null,"visited_at"?: string,"visited_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"dealer_id"?: string,"field_id"?: string,"id"?: string,"note"?: string | null,"visited_at"?: string,"visited_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "visits_field_id_dealer_id_fkey"
      columns: ["field_id","dealer_id"]
isOneToOne: false
      referencedRelation: "fields"
      referencedColumns: ["id","dealer_id"]
    },{
      foreignKeyName: "visits_visited_by_fkey"
      columns: ["visited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "account_deletion_info":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"add_dealer_employee":
{ Args: { "p_dealer_id": string,"p_member_no": string }; Returns: Json
                           },
"admin_dealer_subscriptions":
{ Args: Record<PropertyKey, never>; Returns: {
              "dealer_id": string,"ends_on": string,"kind": string,"last_ends_on": string,"next_starts_on": string
            }[]
                           },
"admin_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"email": string,"employee_of": (string)[],"farmer_of": (string)[],"full_name": string,"is_admin": boolean,"last_used_at": string,"member_no": string,"owner_of": (string)[],"push_enabled": boolean,"user_id": string
            }[]
                           },
"apply_for_dealer":
{ Args: { "p_city": string,"p_district": string,"p_name": string,"p_phone": string }; Returns: string
                           },
"apply_for_dealer_country":
{ Args: { "p_city": string,"p_country": string,"p_district": string,"p_kind": string,"p_name": string,"p_phone": string }; Returns: string
                           },
"apply_for_dealer_kind":
{ Args: { "p_city": string,"p_district": string,"p_kind": string,"p_name": string,"p_phone": string }; Returns: string
                           },
"apply_store_subscription":
{ Args: { "p_auto_renew": boolean,"p_dealer": string,"p_dealer_hint": string,"p_expires_at": string,"p_kind": string,"p_original_id": string,"p_product_id": string,"p_revoked": boolean,"p_sandbox": boolean,"p_starts_at": string,"p_store": string,"p_transaction_id": string,"p_user": string }; Returns: Json
                           },
"cancel_dealer_invitation":
{ Args: { "p_invitation_id": string }; Returns: undefined
                           },
"check_push_dispatch_secret":
{ Args: { "p_secret": string }; Returns: boolean
                           },
"claim_push_notifications":
{ Args: { "p_limit": number,"p_max_attempts": number }; Returns: {
              "attempts": number,"body": string,"id": string,"plan_id": string,"title": string,"user_id": string
            }[]
                           },
"claim_store_refresh":
{ Args: { "p_dealer": string,"p_user": string }; Returns: {
              "original_id": string,"store": string
            }[]
                           },
"create_link_code":
{ Args: { "p_farmer_id": string }; Returns: Json
                           },
"dealer_dashboard":
{ Args: { "p_dealer_id": string,"p_stale_days"?: number }; Returns: Json
                           },
"dealer_frequent_products":
{ Args: { "p_days"?: number,"p_dealer_id": string,"p_limit"?: number }; Returns: {
              "category": string,"dealer_id": string,"default_unit": string,"display_name": string,"formula": string,"id": string,"is_active": boolean,"use_count": number
            }[]
                           },
"dealer_pending_invitations":
{ Args: { "p_dealer_id": string }; Returns: {
              "created_at": string,"expires_at": string,"id": string,"member_no": string
            }[]
                           },
"dealer_report":
{ Args: { "p_dealer_id": string,"p_from": string,"p_to": string }; Returns: Json
                           },
"delete_my_account":
{ Args: { "p_confirm_name"?: string }; Returns: undefined
                           },
"istanbul_day_range":
{ Args: { "day": string }; Returns: unknown
                           },
"istanbul_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"leave_dealer":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"list_field_visits":
{ Args: { "p_dealer_id": string,"p_farmer_id"?: string,"p_filter"?: string,"p_limit"?: number,"p_query"?: string,"p_stale_days"?: number }; Returns: {
              "area_decare": number,"crop": string,"farmer_id": string,"farmer_name": string,"field_id": string,"field_name": string,"last_note": string,"last_visit_at": string,"last_visitor_name": string,"visit_count": number
            }[]
                           },
"list_plans":
{ Args: { "p_as_farmer"?: boolean,"p_cancelled"?: boolean,"p_day"?: string,"p_day_to"?: string,"p_dealer_id"?: string,"p_field_id"?: string,"p_limit"?: number,"p_query"?: string }; Returns: {
              "activity_at": string,"author_name": string,"cancelled_at": string,"cancelled_by_name": string,"crop": string,"dealer_id": string,"dealer_name": string,"farmer_id": string,"farmer_name": string,"field_id": string,"field_name": string,"locked_at": string,"plan_created_at": string,"plan_id": string,"sent_at": string,"version_created_at": string,"version_id": string,"version_no": number,"whatsapp_shared_at": string
            }[]
                           },
"my_dealer_invitations":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"dealer_id": string,"dealer_kind": string,"dealer_name": string,"id": string
            }[]
                           },
"my_dealer_subscription":
{ Args: { "p_dealer_id": string }; Returns: Json
                           },
"my_frequent_products":
{ Args: { "p_dealer_id": string }; Returns: {
              "category": string,"dealer_id": string,"default_unit": string,"display_name": string,"formula": string,"id": string,"is_active": boolean,"use_count": number
            }[]
                           },
"pesticide_pests":
{ Args: { "p_crop_group"?: string }; Returns: string[]
                           },
"redeem_link_code":
{ Args: { "p_code": string }; Returns: Json
                           },
"register_push_token":
{ Args: { "p_platform": string,"p_token": string }; Returns: undefined
                           },
"remove_dealer_employee":
{ Args: { "p_dealer_id": string,"p_user_id": string }; Returns: undefined
                           },
"respond_dealer_invitation":
{ Args: { "p_accept": boolean,"p_invitation_id": string }; Returns: Json
                           },
"review_dealer_application":
{ Args: { "p_approve": boolean,"p_dealer_id": string }; Returns: string
                           },
"save_guest_plan_draft":
{ Args: { "p_base_version_no": number,"p_crop": string,"p_dealer_id": string,"p_guest_name": string,"p_note": string,"p_plan_id": string,"p_request_id"?: string,"p_stages": Json }; Returns: Json
                           },
"save_plan_draft":
{ Args: { "p_base_version_no": number,"p_dealer_id": string,"p_field_id": string,"p_note": string,"p_plan_id": string,"p_request_id"?: string,"p_stages": Json }; Returns: Json
                           },
"set_dealer_partner":
{ Args: { "p_dealer_id": string,"p_partner": boolean,"p_user_id": string }; Returns: undefined
                           },
"tr_fold":
{ Args: { "input": string }; Returns: string
                           },
"unregister_push_token":
{ Args: { "p_token": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
