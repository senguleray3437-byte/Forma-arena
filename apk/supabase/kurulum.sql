-- Forma Arena sunucusu. Supabase > SQL Editor'e tamamini yapistir, Run. Tekrar calistirmak zararsiz.
create table if not exists public.kv (path text collate "C" primary key, val jsonb not null, ts timestamptz not null default now());
alter table public.kv enable row level security;           -- politika yok: tabloya dogrudan erisim kapali
revoke all on public.kv from anon, authenticated;

create or replace function public.kv_has(p text) returns boolean language sql stable set search_path = public as
$$ select exists(select 1 from kv where path = p or (path >= p || '/' and path < p || '0')) $$;

create or replace function public.kv_val(p text) returns text language sql stable set search_path = public as
$$ select val #>> '{}' from kv where path = p $$;

-- alt agaci tek JSON olarak toplar; kalp atisi kesilen kayitlar cevrimdisi sayilir
create or replace function public.kv_tree(p text) returns jsonb language plpgsql stable set search_path = public as $$
declare r record; res jsonb; rel text[]; v jsonb; i int;
begin
  if p = 'lobby/waiting' and exists(select 1 from kv where path = 'lobby/waiting/uid' and ts < now() - interval '20 seconds') then return null; end if;
  for r in select path, val, ts from kv where path = p or (path >= p || '/' and path < p || '0') order by path loop
    v := r.val;
    if r.path ~ '^users/[^/]+/on$' and r.ts < now() - interval '60 seconds' then v := 'false'; end if;
    if r.path = p then return v; end if;
    res := coalesce(res, '{}'); rel := string_to_array(substr(r.path, length(p) + 2), '/');
    for i in 1 .. array_length(rel, 1) - 1 loop
      if res #> rel[1:i] is null then res := jsonb_set(res, rel[1:i], '{}'); end if;
    end loop;
    res := jsonb_set(res, rel, v, true);
  end loop;
  return res;
end $$;

create or replace function public.can_read(p text, me text) returns boolean language plpgsql stable set search_path = public as $$
declare s text[] := string_to_array(p, '/'); n int := array_length(string_to_array(p, '/'), 1);
begin
  if me is null or n < 2 then return false; end if;
  case s[1]
    when 'users', 'clubs', 'lobby' then return true;
    when 'requests', 'friends' then return s[2] = me;
    when 'invites' then return s[2] = me or (n >= 3 and s[3] = me);
    when 'chat' then return kv_has('clubs/' || s[2] || '/members/' || me);
    when 'rooms' then return coalesce(kv_val('rooms/' || s[2] || '/host') = me or kv_val('rooms/' || s[2] || '/guest') = me, false);
    else return false;
  end case;
end $$;

create or replace function public.can_write(p text, v jsonb, me text) returns boolean language plpgsql stable set search_path = public as $$
declare s text[] := string_to_array(p, '/'); n int := array_length(string_to_array(p, '/'), 1); del boolean := v is null; room text;
begin
  if me is null or n < 2 or length(p) > 300 or '' = any(s) or length(coalesce(v::text, '')) > 20000 then return false; end if;
  case s[1]
    when 'users' then
      return n = 3 and s[2] = me and s[3] in ('team','manager','teamL','managerL','cups','on') and jsonb_typeof(v) in ('string','number','boolean') and length(v::text) <= 80;
    when 'requests' then
      return n = 3 and ((s[2] = me and del) or (s[3] = me and v = 'true'));
    when 'friends' then
      return n = 3 and (del or v = 'true') and (s[2] = me or (s[3] = me and (del or kv_has('requests/' || me || '/' || s[2]))));
    when 'clubs' then
      if n = 2 then
        return not del and not kv_has(p) and v->>'owner' = me and length(v->>'name') <= 20 and length(v->>'nameL') <= 40 and v->'members' = jsonb_build_object(me, true);
      end if;
      if n <> 4 or s[3] <> 'members' or s[4] <> me then return false; end if;
      return del or (v = 'true' and kv_has('clubs/' || s[2] || '/owner')
        and (select count(*) from kv where path >= 'clubs/' || s[2] || '/members/' and path < 'clubs/' || s[2] || '/members0') < 30);
    when 'chat' then
      return n = 3 and not del and not kv_has(p) and kv_has('clubs/' || s[2] || '/members/' || me) and v->>'uid' = me
        and jsonb_typeof(v->'text') = 'string' and length(v->>'text') <= 140 and jsonb_typeof(v->'name') = 'string' and length(v->>'name') <= 22;
    when 'reports' then
      return n = 2 and not del and not kv_has(p) and v->>'by' = me;
    when 'lobby' then
      return p = 'lobby/waiting' and (del or v->>'uid' = me);
    when 'invites' then
      return n = 3 and (s[2] = me or s[3] = me);
    when 'rooms' then
      room := 'rooms/' || s[2];
      if n = 2 then
        if del then return kv_val(room || '/host') = me or not kv_has(room); end if;
        return not kv_has(room) and v->>'host' = me and v->'guest' is null;
      end if;
      if n = 3 and s[3] = 'guest' then return not kv_has(p) and kv_has(room || '/host') and v #>> '{}' = me; end if;
      if n = 4 and s[3] = 'info' and s[4] = '1' then return kv_val(room || '/guest') = me; end if;
      if n = 4 and s[3] = 'left' then return s[4] = me; end if;
      return false;
    else return false;
  end case;
end $$;

create or replace function public.kv_apply(p text, v jsonb) returns void language plpgsql set search_path = public as $$
begin
  delete from kv where path = p or (path >= p || '/' and path < p || '0');
  if v is null then return; end if;
  insert into kv(path, val)
  with recursive t(path, val) as (
    select p, v
    union all
    select t.path || '/' || e.key, e.value from t, jsonb_each(case when jsonb_typeof(t.val) = 'object' then t.val else '{}' end) e
  )
  select path, val from t where jsonb_typeof(val) not in ('object', 'null');
end $$;

-- istemcinin cagirdigi islevler
create or replace function public.net_read(p text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(can_read(p, auth.uid()::text), false) then raise exception 'izin yok: %', p; end if;
  return kv_tree(p);
end $$;

create or replace function public.net_last(p text, n int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare res jsonb;
begin
  if not coalesce(can_read(p, auth.uid()::text), false) then raise exception 'izin yok: %', p; end if;
  select jsonb_object_agg(id, kv_tree(p || '/' || id)) into res from (
    select distinct split_part(substr(path, length(p) + 2), '/', 1) as id from kv where path >= p || '/' and path < p || '0'
    order by id desc limit least(n, 60)) x;
  return res;
end $$;

create or replace function public.net_find(col text, child text, value text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare res jsonb;
begin
  if auth.uid() is null or not ((col = 'users' and child in ('teamL','managerL')) or (col = 'clubs' and child = 'nameL')) then raise exception 'izin yok'; end if;
  select jsonb_object_agg(id, kv_tree(col || '/' || id)) into res from (
    select split_part(path, '/', 2) as id from kv
    where path >= col || '/' and path < col || '0' and split_part(path, '/', 3) = child and val = to_jsonb(value) limit 10) x;
  return coalesce(res, '{}');
end $$;

create or replace function public.net_write(ops jsonb) returns void language plpgsql security definer set search_path = public as $$
declare o record; me text := auth.uid()::text;
begin
  perform pg_advisory_xact_lock(727274);
  if (select count(*) from jsonb_object_keys(ops)) > 12 then raise exception 'cok fazla islem'; end if;
  for o in select key, nullif(value, 'null'::jsonb) as v from jsonb_each(ops) loop   -- once hepsi eski duruma gore denetlenir
    if not coalesce(can_write(o.key, o.v, me), false) then raise exception 'izin yok: %', o.key; end if;
  end loop;
  for o in select key, nullif(value, 'null'::jsonb) as v from jsonb_each(ops) loop perform kv_apply(o.key, o.v); end loop;
  if random() < 0.02 then
    delete from kv where (path like 'rooms/%' or path like 'invites/%' or path like 'lobby/%') and ts < now() - interval '1 day';
  end if;
end $$;

-- karsilastir ve degistir (eslestirme icin)
create or replace function public.net_cas(p text, expected jsonb, value jsonb) returns boolean language plpgsql security definer set search_path = public as $$
declare me text := auth.uid()::text; v jsonb := nullif(value, 'null'::jsonb);
begin
  perform pg_advisory_xact_lock(727274);
  if p <> 'lobby/waiting' or me is null then raise exception 'izin yok'; end if;
  if kv_tree(p) is distinct from nullif(expected, 'null'::jsonb) then return false; end if;
  if not coalesce(can_write(p, v, me), false) then raise exception 'izin yok: %', p; end if;
  perform kv_apply(p, v);
  return true;
end $$;

-- "hala buradayim"
create or replace function public.net_touch(p text) returns void language plpgsql security definer set search_path = public as $$
declare me text := auth.uid()::text;
begin
  if p = 'users/' || me || '/on' then perform kv_apply(p, 'true');
  elsif p = 'lobby/waiting' and kv_val('lobby/waiting/uid') = me then update kv set ts = now() where path >= 'lobby/waiting/' and path < 'lobby/waiting0';
  end if;
end $$;

revoke execute on function public.kv_has(text), public.kv_val(text), public.kv_tree(text), public.can_read(text,text), public.can_write(text,jsonb,text), public.kv_apply(text,jsonb) from public, anon, authenticated;
revoke execute on function public.net_read(text), public.net_last(text,int), public.net_find(text,text,text), public.net_write(jsonb), public.net_cas(text,jsonb,jsonb), public.net_touch(text) from public, anon;
grant execute on function public.net_read(text), public.net_last(text,int), public.net_find(text,text,text), public.net_write(jsonb), public.net_cas(text,jsonb,jsonb), public.net_touch(text) to authenticated;
