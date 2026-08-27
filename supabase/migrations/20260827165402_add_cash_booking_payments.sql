alter type public.booking_status add value if not exists 'pending_confirmation' after 'pending_payment';
