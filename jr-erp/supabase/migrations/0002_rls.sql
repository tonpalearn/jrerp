-- RLS Policies for JR ERP

alter table public.users               enable row level security;
alter table public.customers           enable row level security;
alter table public.quotations          enable row level security;
alter table public.quotation_lines     enable row level security;
alter table public.billings            enable row level security;
alter table public.billing_installments enable row level security;
alter table public.receipts            enable row level security;
alter table public.jobs                enable row level security;
alter table public.doc_sequences       enable row level security;

-- Helper: current user role
create or replace function my_role() returns text language sql security definer stable as
$$ select role from public.users where id = auth.uid(); $$;

-- ─── USERS ─────────────────────────────────────────────────────────────
create policy "users: read own" on public.users for select using (id = auth.uid());
create policy "users: owner read all" on public.users for select using (my_role() in ('owner','admin'));
create policy "users: admin manage" on public.users for all using (my_role() in ('owner','admin'));

-- ─── CUSTOMERS ─────────────────────────────────────────────────────────
create policy "customers: all auth" on public.customers for select using (auth.uid() is not null);
create policy "customers: sales+ write" on public.customers for insert with check (my_role() in ('owner','admin','sales'));
create policy "customers: sales+ update" on public.customers for update using (my_role() in ('owner','admin','sales'));
create policy "customers: admin delete" on public.customers for delete using (my_role() in ('owner','admin'));

-- ─── QUOTATIONS ────────────────────────────────────────────────────────
create policy "quotations: all auth read" on public.quotations for select using (auth.uid() is not null);
create policy "quotations: sales+ write" on public.quotations for insert with check (my_role() in ('owner','admin','sales'));
create policy "quotations: sales+ update" on public.quotations for update using (my_role() in ('owner','admin','sales'));

-- ─── QUOTATION LINES ───────────────────────────────────────────────────
create policy "qt_lines: all auth read" on public.quotation_lines for select using (auth.uid() is not null);
create policy "qt_lines: sales+ write" on public.quotation_lines for all using (my_role() in ('owner','admin','sales'));

-- ─── BILLINGS ──────────────────────────────────────────────────────────
create policy "billings: all auth read" on public.billings for select using (auth.uid() is not null);
create policy "billings: sales+ write" on public.billings for all using (my_role() in ('owner','admin','sales'));

-- ─── BILLING INSTALLMENTS ──────────────────────────────────────────────
create policy "bl_inst: all auth read" on public.billing_installments for select using (auth.uid() is not null);
create policy "bl_inst: sales+ write"  on public.billing_installments for all using (my_role() in ('owner','admin','sales'));

-- ─── RECEIPTS ──────────────────────────────────────────────────────────
create policy "receipts: all auth read" on public.receipts for select using (auth.uid() is not null);
create policy "receipts: sales+ write"  on public.receipts for all using (my_role() in ('owner','admin','sales'));

-- ─── JOBS ──────────────────────────────────────────────────────────────
create policy "jobs: all auth read" on public.jobs for select using (auth.uid() is not null);
create policy "jobs: sales create"  on public.jobs for insert with check (my_role() in ('owner','admin','sales'));
create policy "jobs: all auth update status" on public.jobs for update using (auth.uid() is not null);

-- ─── DOC SEQUENCES (service only) ──────────────────────────────────────
create policy "doc_seq: service only" on public.doc_sequences for all using (my_role() in ('owner','admin','sales'));
