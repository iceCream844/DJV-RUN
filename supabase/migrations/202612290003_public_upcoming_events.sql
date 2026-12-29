create policy "family can read upcoming event details" on public.events
for select to anon, authenticated
using (status = 'UPCOMING');
