-- Run only on a disposable database after funds.sql.
begin;
set local role service_role;
do $$
declare writer uuid:=gen_random_uuid(); reviewer uuid:=gen_random_uuid();
  incoming uuid; outgoing uuid;
begin
  insert into public.ankara_funds(reference,region,category,amount,occurred,description,media,proof,author)
  values ('TEST01','DKI Jakarta',0,100,current_date,'test receipt','image/jpeg',repeat('A',32),writer),
         ('TEST02','DKI Jakarta',1,80,current_date,'test expense','video/mp4',repeat('A',32),writer),
         ('TEST03','DKI Jakarta',1,40,current_date,'test excess','image/jpeg',repeat('A',32),writer),
         ('TEST04','Jawa Barat',2,5,current_date,'test region','image/jpeg',repeat('A',32),writer);
  select id into incoming from public.ankara_funds where reference='TEST01';
  select id into outgoing from public.ankara_funds where reference='TEST02';
  assert not public.ankara_review(incoming,writer,'approved','check');
  assert not public.ankara_review(outgoing,reviewer,'approved','check');
  assert public.ankara_review(incoming,reviewer,'approved','check');
  assert not public.ankara_review(incoming,reviewer,'approved','check');
  assert public.ankara_review(outgoing,reviewer,'approved','check');
  assert not public.ankara_review((select id from public.ankara_funds where reference='TEST03'),reviewer,'approved','check');
  assert not public.ankara_review((select id from public.ankara_funds where reference='TEST04'),reviewer,'approved','check');
  assert public.ankara_review((select id from public.ankara_funds where reference='TEST03'),reviewer,'rejected','check');
  assert not has_table_privilege('anon','public.ankara_funds','SELECT');
  assert not has_table_privilege('authenticated','public.ankara_funds','UPDATE');
  assert not has_function_privilege('authenticated','public.ankara_review(uuid,uuid,text,text)','EXECUTE');
end $$;
rollback;
