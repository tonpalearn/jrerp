-- JR ERP Schema v1.0
-- Run in Supabase SQL Editor

-- Enable UUID
create extension if not exists "uuid-ossp";

-- ─── USERS (extends auth.users) ────────────────────────────────────────
create table public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  role        text not null default 'sales' check (role in ('owner','admin','sales','production')),
  created_at  timestamptz default now()
);

-- ─── CUSTOMERS ─────────────────────────────────────────────────────────
create table public.customers (
  id             uuid primary key default uuid_generate_v4(),
  name           text not null,
  tax_id         text,
  address        text,
  phone          text,
  email          text,
  customer_type  text not null default 'retail' check (customer_type in ('retail','project')),
  contact_person text,
  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
);

-- ─── QUOTATIONS ────────────────────────────────────────────────────────
create table public.quotations (
  id                   uuid primary key default uuid_generate_v4(),
  doc_no               text not null,
  revision             int not null default 0,
  customer_id          uuid references public.customers(id) on delete restrict,
  job_name             text,
  issue_date           date not null default current_date,
  valid_until          date,
  customer_type        text not null default 'retail' check (customer_type in ('retail','project')),
  vat_option           text not null default 'include_vat' check (vat_option in ('include_vat','exclude_vat','withholding_tax')),
  discount_pct         numeric(5,2) default 0,
  install_by_customer  boolean default false,
  scaffold_surcharge   numeric(12,2) default 0,
  status               text not null default 'draft' check (status in ('draft','sent','approved','cancelled')),
  grand_total          numeric(14,2) default 0,
  notes                text,
  created_by           uuid references public.users(id),
  created_at           timestamptz default now(),
  updated_at           timestamptz default now(),
  unique (doc_no, revision)
);

-- ─── QUOTATION LINES ───────────────────────────────────────────────────
create table public.quotation_lines (
  id              uuid primary key default uuid_generate_v4(),
  quotation_id    uuid not null references public.quotations(id) on delete cascade,
  line_no         int not null,
  position_name   text,
  product_model   text check (product_model in ('Z100','Z120','Z145D','Z120W','other')),
  width_m         numeric(8,3) default 0,
  height_m        numeric(8,3) default 0,
  area_sqm        numeric(10,3) default 0,
  fabric_type     text,
  control_system  text check (control_system in ('manual','aok220','dooya','aok50n')),
  unit_price      numeric(12,2) default 0,
  line_total      numeric(12,2) default 0,
  landed_cost     numeric(12,2) default 0,
  created_at      timestamptz default now()
);

-- ─── BILLINGS ──────────────────────────────────────────────────────────
create table public.billings (
  id            uuid primary key default uuid_generate_v4(),
  doc_no        text not null unique,
  quotation_id  uuid references public.quotations(id) on delete restrict,
  customer_id   uuid references public.customers(id) on delete restrict,
  vat_option    text not null default 'include_vat',
  grand_total   numeric(14,2) default 0,
  status        text not null default 'draft' check (status in ('draft','sent','partially_paid','paid')),
  notes         text,
  created_by    uuid references public.users(id),
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- ─── BILLING INSTALLMENTS ──────────────────────────────────────────────
create table public.billing_installments (
  id              uuid primary key default uuid_generate_v4(),
  billing_id      uuid not null references public.billings(id) on delete cascade,
  installment_no  int not null,
  label           text,
  percent         numeric(5,2),
  amount          numeric(14,2) not null,
  due_date        date,
  paid_at         timestamptz,
  payment_method  text check (payment_method in ('transfer','cash','cheque')),
  status          text not null default 'pending' check (status in ('pending','paid')),
  created_at      timestamptz default now()
);

-- ─── RECEIPTS ──────────────────────────────────────────────────────────
create table public.receipts (
  id              uuid primary key default uuid_generate_v4(),
  doc_no          text not null unique,
  installment_id  uuid references public.billing_installments(id) on delete restrict,
  customer_id     uuid references public.customers(id) on delete restrict,
  amount          numeric(14,2) not null,
  payment_method  text,
  issued_at       timestamptz default now(),
  created_by      uuid references public.users(id)
);

-- ─── JOBS ──────────────────────────────────────────────────────────────
create table public.jobs (
  id                      uuid primary key default uuid_generate_v4(),
  quotation_id            uuid references public.quotations(id) on delete restrict,
  customer_id             uuid references public.customers(id) on delete restrict,
  status                  text not null default 'waiting' check (status in ('waiting','producing','qc','installing','done')),
  assigned_installer      uuid references public.users(id),
  scheduled_measure_date  date,
  scheduled_install_date  date,
  notes                   text,
  status_updated_at       timestamptz default now(),
  created_at              timestamptz default now(),
  updated_at              timestamptz default now()
);

-- ─── DOC SEQUENCE (per month, per prefix) ──────────────────────────────
create table public.doc_sequences (
  id         uuid primary key default uuid_generate_v4(),
  prefix     text not null,
  year_month text not null,
  last_seq   int not null default 0,
  unique (prefix, year_month)
);

-- ─── UPDATED_AT TRIGGER ────────────────────────────────────────────────
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger trg_customers_updated before update on public.customers for each row execute function update_updated_at();
create trigger trg_quotations_updated before update on public.quotations for each row execute function update_updated_at();
create trigger trg_billings_updated   before update on public.billings   for each row execute function update_updated_at();
create trigger trg_jobs_updated       before update on public.jobs       for each row execute function update_updated_at();

-- ─── NEXT DOC NO FUNCTION ──────────────────────────────────────────────
create or replace function next_doc_no(p_prefix text)
returns text language plpgsql as $$
declare
  v_ym   text := to_char(now(), 'YYYYMM');
  v_seq  int;
begin
  insert into public.doc_sequences (prefix, year_month, last_seq)
  values (p_prefix, v_ym, 1)
  on conflict (prefix, year_month)
  do update set last_seq = doc_sequences.last_seq + 1
  returning last_seq into v_seq;
  return p_prefix || v_ym || lpad(v_seq::text, 4, '0');
end;
$$;

-- ─── AUTO CREATE USER PROFILE ──────────────────────────────────────────
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.users (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', coalesce(new.raw_user_meta_data->>'role','sales'));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();
