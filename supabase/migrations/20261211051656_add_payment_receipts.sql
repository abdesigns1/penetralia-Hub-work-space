alter table public.payments
  add column if not exists receipt_path text,
  add column if not exists receipt_original_name text,
  add column if not exists receipt_uploaded_at timestamptz;

comment on column public.payments.receipt_path is
  'Private Supabase Storage object path for a customer bank-transfer receipt.';

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'payment-receipts',
  'payment-receipts',
  false,
  4194304,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can read payment receipts" on storage.objects;
create policy "Admins can read payment receipts"
on storage.objects for select to authenticated
using (
  bucket_id = 'payment-receipts'
  and exists (
    select 1
    from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

drop policy if exists "Admins can delete payment receipts" on storage.objects;
create policy "Admins can delete payment receipts"
on storage.objects for delete to authenticated
using (
  bucket_id = 'payment-receipts'
  and exists (
    select 1
    from public.admin_profiles
    where admin_profiles.id = (select auth.uid())
      and admin_profiles.role in ('admin', 'owner')
  )
);

notify pgrst, 'reload schema';
