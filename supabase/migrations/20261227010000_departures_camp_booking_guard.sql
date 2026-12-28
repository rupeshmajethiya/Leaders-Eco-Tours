-- Enforce published, non-deleted camp status for camp-linked departures
-- in both hold_departure_seats RPC and departures_public_read RLS policy.
-- NOT executed automatically; review and run in Supabase SQL Editor.

create or replace function public.hold_departure_seats(
  p_departure_id uuid,
  p_payer_name text,
  p_payer_phone text,
  p_payer_email text,
  p_seat_count integer,
  p_parental_consent boolean,
  p_participants jsonb
)
returns table (
  ok boolean,
  error_code text,
  booking_id uuid,
  amount_paise integer,
  hold_expires_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dep public.departures%rowtype;
  v_booking_id uuid;
  v_amount integer;
  v_expires timestamptz := now() + interval '15 minutes';
begin
  if p_seat_count is null or p_seat_count < 1 or p_seat_count > 20 then
    return query select false, 'invalid_seat_count', null::uuid, null::integer, null::timestamptz;
    return;
  end if;

  -- Lock the departure row so two concurrent buyers cannot claim the last seat
  select *
  into v_dep
  from public.departures
  where id = p_departure_id
  for update;

  if not found or v_dep.deleted_at is not null or v_dep.status <> 'published' or not v_dep.booking_open then
    return query select false, 'departure_unavailable', null::uuid, null::integer, null::timestamptz;
    return;
  end if;

  -- Require camp-linked departures to reference a published, non-deleted camp
  if v_dep.camp_id is not null and not exists (
    select 1
    from public.camps c
    where c.id = v_dep.camp_id
      and c.status = 'published'
      and c.deleted_at is null
  ) then
    return query select false, 'departure_unavailable', null::uuid, null::integer, null::timestamptz;
    return;
  end if;

  if (v_dep.seats_held + v_dep.seats_booked + p_seat_count) > v_dep.capacity then
    return query select false, 'insufficient_seats', null::uuid, null::integer, null::timestamptz;
    return;
  end if;

  -- Server-computed amount strictly from DB integer price_paise
  v_amount := v_dep.price_paise * p_seat_count;

  update public.departures
  set seats_held = seats_held + p_seat_count,
      updated_at = now()
  where id = p_departure_id;

  insert into public.bookings (
    departure_id, payer_name, payer_phone, payer_email,
    seat_count, amount_paise, status, hold_expires_at, parental_consent
  )
  values (
    p_departure_id, p_payer_name, p_payer_phone, coalesce(p_payer_email, ''),
    p_seat_count, v_amount, 'held', v_expires, coalesce(p_parental_consent, false)
  )
  returning id into v_booking_id;

  insert into public.participants (booking_id, name, age)
  select
    v_booking_id,
    btrim(el ->> 'name'),
    (el ->> 'age')::integer
  from jsonb_array_elements(coalesce(p_participants, '[]'::jsonb)) as el;

  return query select true, null::text, v_booking_id, v_amount, v_expires;
end;
$$;

revoke execute on function public.hold_departure_seats(uuid, text, text, text, integer, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.hold_departure_seats(uuid, text, text, text, integer, boolean, jsonb) to service_role;

drop policy if exists departures_public_read on public.departures;
create policy departures_public_read on public.departures
  for select using (
    status = 'published'
    and booking_open = true
    and deleted_at is null
    and (
      camp_id is null
      or public.is_published_camp(camp_id)
    )
  );
