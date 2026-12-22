-- Leaders Eco Tours — Stage 4 Atomic Booking & Payment RPCs
-- All functions are SECURITY DEFINER and executable ONLY by service_role.

-- 1. Atomic 15-minute seat hold (row-locks departure with FOR UPDATE)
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

-- 2. Release expired seat holds (safe to call from daily cron & checkout)
create or replace function public.release_expired_holds()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row record;
  v_count integer := 0;
begin
  for v_row in
    select id, departure_id, seat_count
    from public.bookings
    where status = 'held'
      and hold_expires_at is not null
      and hold_expires_at < now()
    for update skip locked
  loop
    update public.bookings
    set status = 'expired', updated_at = now()
    where id = v_row.id;

    update public.departures
    set seats_held = greatest(0, seats_held - v_row.seat_count),
        updated_at = now()
    where id = v_row.departure_id;

    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- 3. Finalize captured payment from verified Razorpay webhook
create or replace function public.finalize_paid_booking(
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_paid_amount_paise integer,
  p_currency text,
  p_raw_status text
)
returns table (
  result_status text,
  booking_id uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_b public.bookings%rowtype;
begin
  select *
  into v_b
  from public.bookings
  where razorpay_order_id = p_razorpay_order_id
  for update;

  if not found then
    return query select 'booking_not_found', null::uuid;
    return;
  end if;

  -- Idempotent: already paid or already flagged
  if v_b.status in ('paid', 'refunded') then
    return query select v_b.status::text, v_b.id;
    return;
  end if;

  -- Always record payment entry
  insert into public.payments (
    booking_id, razorpay_order_id, razorpay_payment_id,
    amount_paise, currency, status, raw_status
  )
  values (
    v_b.id, p_razorpay_order_id, p_razorpay_payment_id,
    p_paid_amount_paise, coalesce(p_currency, 'INR'), 'captured', coalesce(p_raw_status, 'captured')
  )
  on conflict (razorpay_payment_id) do update
    set status = 'captured',
        raw_status = excluded.raw_status,
        updated_at = now();

  -- Amount or currency mismatch -> flag for manual refund review
  if p_paid_amount_paise <> v_b.amount_paise or coalesce(p_currency, 'INR') <> 'INR' then
    update public.bookings
    set status = 'refund_review',
        notes = concat_ws(' | ', nullif(notes, ''), 'Amount/currency mismatch on webhook'),
        updated_at = now()
    where id = v_b.id;
    if v_b.status = 'held' then
      update public.departures
      set seats_held = greatest(0, seats_held - v_b.seat_count), updated_at = now()
      where id = v_b.departure_id;
    end if;
    return query select 'refund_review_amount_mismatch', v_b.id;
    return;
  end if;

  -- Paid after hold expired -> flag for refund review (never silently oversell)
  if v_b.status = 'expired' or (v_b.hold_expires_at is not null and v_b.hold_expires_at < now()) then
    if v_b.status = 'held' then
      update public.departures
      set seats_held = greatest(0, seats_held - v_b.seat_count), updated_at = now()
      where id = v_b.departure_id;
    end if;
    update public.bookings
    set status = 'refund_review',
        notes = concat_ws(' | ', nullif(notes, ''), 'Payment captured after hold expired'),
        updated_at = now()
    where id = v_b.id;
    return query select 'refund_review_late_payment', v_b.id;
    return;
  end if;

  -- Happy path: move seats from held -> booked
  if v_b.status in ('held', 'pending_payment', 'failed') then
    perform 1 from public.departures where id = v_b.departure_id for update;
    if v_b.status in ('held', 'pending_payment') then
      update public.departures
      set seats_held = greatest(0, seats_held - v_b.seat_count),
          seats_booked = seats_booked + v_b.seat_count,
          updated_at = now()
      where id = v_b.departure_id;
    else
      -- Failed earlier: re-verify capacity before confirming out-of-order capture
      update public.departures
      set seats_booked = seats_booked + v_b.seat_count,
          updated_at = now()
      where id = v_b.departure_id
        and (seats_held + seats_booked + v_b.seat_count) <= capacity;
      if not found then
        update public.bookings
        set status = 'refund_review',
            notes = concat_ws(' | ', nullif(notes, ''), 'Late capture after failure with no seat left'),
            updated_at = now()
        where id = v_b.id;
        return query select 'refund_review_no_seat', v_b.id;
        return;
      end if;
    end if;

    update public.bookings
    set status = 'paid', updated_at = now()
    where id = v_b.id;
    return query select 'paid', v_b.id;
    return;
  end if;

  return query select v_b.status::text, v_b.id;
end;
$$;

-- 4. Failed payment webhook handler
create or replace function public.mark_booking_payment_failed(
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_amount_paise integer,
  p_raw_status text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_b public.bookings%rowtype;
begin
  select * into v_b from public.bookings where razorpay_order_id = p_razorpay_order_id for update;
  if not found then return 'booking_not_found'; end if;

  -- Ignore late failure webhook if booking already succeeded (out-of-order safety)
  if v_b.status in ('paid', 'refunded', 'refund_review') then
    return 'ignored_out_of_order';
  end if;

  insert into public.payments (
    booking_id, razorpay_order_id, razorpay_payment_id,
    amount_paise, currency, status, raw_status
  )
  values (
    v_b.id, p_razorpay_order_id, p_razorpay_payment_id,
    greatest(0, coalesce(p_amount_paise, v_b.amount_paise)), 'INR', 'failed', coalesce(p_raw_status, 'failed')
  )
  on conflict (razorpay_payment_id) do update
    set status = 'failed', raw_status = excluded.raw_status, updated_at = now()
    where public.payments.status <> 'captured';

  if v_b.status = 'held' then
    update public.departures
    set seats_held = greatest(0, seats_held - v_b.seat_count), updated_at = now()
    where id = v_b.departure_id;
  end if;

  update public.bookings set status = 'failed', updated_at = now() where id = v_b.id;
  return 'failed';
end;
$$;

-- 5. Refund webhook handler (releases booked seats safely)
create or replace function public.mark_booking_refunded(
  p_razorpay_payment_id text,
  p_raw_status text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pay public.payments%rowtype;
  v_b public.bookings%rowtype;
begin
  select * into v_pay from public.payments where razorpay_payment_id = p_razorpay_payment_id for update;
  if not found then return 'payment_not_found'; end if;

  select * into v_b from public.bookings where id = v_pay.booking_id for update;
  if not found then return 'booking_not_found'; end if;

  update public.payments set status = 'refunded', raw_status = coalesce(p_raw_status, 'refunded'), updated_at = now()
  where id = v_pay.id;

  if v_b.status = 'paid' then
    update public.departures
    set seats_booked = greatest(0, seats_booked - v_b.seat_count), updated_at = now()
    where id = v_b.departure_id;
  end if;

  update public.bookings set status = 'refunded', updated_at = now() where id = v_b.id;
  return 'refunded';
end;
$$;

-- Lock RPC execution strictly to service_role (never anon/authenticated)
revoke all on function public.hold_departure_seats(uuid, text, text, text, integer, boolean, jsonb) from public, anon, authenticated;
revoke all on function public.release_expired_holds() from public, anon, authenticated;
revoke all on function public.finalize_paid_booking(text, text, integer, text, text) from public, anon, authenticated;
revoke all on function public.mark_booking_payment_failed(text, text, integer, text) from public, anon, authenticated;
revoke all on function public.mark_booking_refunded(text, text) from public, anon, authenticated;

grant execute on function public.hold_departure_seats(uuid, text, text, text, integer, boolean, jsonb) to service_role;
grant execute on function public.release_expired_holds() to service_role;
grant execute on function public.finalize_paid_booking(text, text, integer, text, text) to service_role;
grant execute on function public.mark_booking_payment_failed(text, text, integer, text) to service_role;
grant execute on function public.mark_booking_refunded(text, text) to service_role;
