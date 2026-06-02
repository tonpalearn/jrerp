export type UserRole = 'owner' | 'admin' | 'sales' | 'production'
export type CustomerType = 'retail' | 'project'
export type VatOption = 'include_vat' | 'exclude_vat' | 'withholding_tax'
export type QuotationStatus = 'draft' | 'sent' | 'approved' | 'cancelled'
export type BillingStatus = 'draft' | 'sent' | 'partially_paid' | 'paid'
export type InstallmentStatus = 'pending' | 'paid'
export type JobStatus = 'waiting' | 'producing' | 'qc' | 'installing' | 'done'
export type ProductModel = 'Z100' | 'Z120' | 'Z145D' | 'Z120W' | 'other'
export type ControlSystem = 'manual' | 'aok220' | 'dooya' | 'aok50n'
export type PaymentMethod = 'transfer' | 'cash' | 'cheque'

export interface Database {
  public: {
    Tables: {
      users: {
        Row: { id: string; email: string; full_name: string | null; role: UserRole; created_at: string }
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['users']['Insert']>
      }
      customers: {
        Row: { id: string; name: string; tax_id: string | null; address: string | null; phone: string | null; email: string | null; customer_type: CustomerType; contact_person: string | null; created_at: string; updated_at: string }
        Insert: Omit<Database['public']['Tables']['customers']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['customers']['Insert']>
      }
      quotations: {
        Row: { id: string; doc_no: string; revision: number; customer_id: string | null; job_name: string | null; issue_date: string; valid_until: string | null; customer_type: CustomerType; vat_option: VatOption; discount_pct: number; install_by_customer: boolean; scaffold_surcharge: number; status: QuotationStatus; grand_total: number; notes: string | null; created_by: string | null; created_at: string; updated_at: string }
        Insert: Omit<Database['public']['Tables']['quotations']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['quotations']['Insert']>
      }
      quotation_lines: {
        Row: { id: string; quotation_id: string; line_no: number; position_name: string | null; product_model: ProductModel | null; width_m: number; height_m: number; area_sqm: number; fabric_type: string | null; control_system: ControlSystem | null; unit_price: number; line_total: number; landed_cost: number; created_at: string }
        Insert: Omit<Database['public']['Tables']['quotation_lines']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['quotation_lines']['Insert']>
      }
      billings: {
        Row: { id: string; doc_no: string; quotation_id: string | null; customer_id: string | null; vat_option: VatOption; grand_total: number; status: BillingStatus; notes: string | null; created_by: string | null; created_at: string; updated_at: string }
        Insert: Omit<Database['public']['Tables']['billings']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['billings']['Insert']>
      }
      billing_installments: {
        Row: { id: string; billing_id: string; installment_no: number; label: string | null; percent: number | null; amount: number; due_date: string | null; paid_at: string | null; payment_method: PaymentMethod | null; status: InstallmentStatus; created_at: string }
        Insert: { billing_id: string; installment_no: number; label?: string | null; percent?: number | null; amount: number; due_date?: string | null; paid_at?: string | null; payment_method?: PaymentMethod | null; status?: InstallmentStatus }
        Update: { billing_id?: string; installment_no?: number; label?: string | null; percent?: number | null; amount?: number; due_date?: string | null; paid_at?: string | null; payment_method?: PaymentMethod | null; status?: InstallmentStatus }
      }
      receipts: {
        Row: { id: string; doc_no: string; installment_id: string | null; customer_id: string | null; amount: number; payment_method: string | null; issued_at: string; created_by: string | null }
        Insert: Omit<Database['public']['Tables']['receipts']['Row'], 'id'>
        Update: Partial<Database['public']['Tables']['receipts']['Insert']>
      }
      jobs: {
        Row: { id: string; quotation_id: string | null; customer_id: string | null; status: JobStatus; assigned_installer: string | null; scheduled_measure_date: string | null; scheduled_install_date: string | null; notes: string | null; status_updated_at: string; created_at: string; updated_at: string }
        Insert: Omit<Database['public']['Tables']['jobs']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['jobs']['Insert']>
      }
    }
    Functions: {
      next_doc_no: { Args: { p_prefix: string }; Returns: string }
      my_role: { Args: Record<string, never>; Returns: UserRole }
    }
  }
}
