grant insert, update, delete on public.space_pricing_options to authenticated;

create policy "Administrators can read all space pricing"
  on public.space_pricing_options for select
  to authenticated
  using (
    exists (
      select 1
      from public.admin_profiles
      where admin_profiles.id = (select auth.uid())
        and admin_profiles.role in ('admin', 'owner')
    )
  );

create policy "Administrators can insert space pricing"
  on public.space_pricing_options for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.admin_profiles
      where admin_profiles.id = (select auth.uid())
        and admin_profiles.role in ('admin', 'owner')
    )
  );

create policy "Administrators can update space pricing"
  on public.space_pricing_options for update
  to authenticated
  using (
    exists (
      select 1
      from public.admin_profiles
      where admin_profiles.id = (select auth.uid())
        and admin_profiles.role in ('admin', 'owner')
    )
  )
  with check (
    exists (
      select 1
      from public.admin_profiles
      where admin_profiles.id = (select auth.uid())
        and admin_profiles.role in ('admin', 'owner')
    )
  );

create policy "Administrators can delete space pricing"
  on public.space_pricing_options for delete
  to authenticated
  using (
    exists (
      select 1
      from public.admin_profiles
      where admin_profiles.id = (select auth.uid())
        and admin_profiles.role in ('admin', 'owner')
    )
  );
