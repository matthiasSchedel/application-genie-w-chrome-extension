-- Create private CVs bucket
insert into storage.buckets (id, name, public)
values ('cvs', 'cvs', false);

-- Storage policies for CVs bucket
create policy "Users can upload own CVs"
  on storage.objects for insert
  with check (
    bucket_id = 'cvs' and
    auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can view own CVs"
  on storage.objects for select
  using (
    bucket_id = 'cvs' and
    auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete own CVs"
  on storage.objects for delete
  using (
    bucket_id = 'cvs' and
    auth.uid()::text = (storage.foldername(name))[1]
  );
