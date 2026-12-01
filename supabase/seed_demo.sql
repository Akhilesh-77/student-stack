-- Optional Clearly Identified Demo Seed Data
-- Run ONLY if you want sample campus listings (all marked is_demo = true)
-- Prerequisite: Run 001_initial_schema.sql, 002_storage_and_realtime.sql, and seed.sql first.

do $$
declare
  demo_user_1 uuid := '11111111-1111-4111-8111-111111111101';
  demo_user_2 uuid := '11111111-1111-4111-8111-111111111102';
  cat_calc uuid;
  cat_kits uuid;
  cat_lab uuid;
  cat_books uuid;
  cat_comp uuid;
begin
  -- Create demo auth users if not present (email confirmed, @rvc.edu.in domain)
  insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
  values
    (
      demo_user_1,
      'demo.ananya.ec@rvc.edu.in',
      now(),
      '{"full_name": "Ananya Rao (Demo)"}'::jsonb,
      'authenticated',
      'authenticated'
    ),
    (
      demo_user_2,
      'demo.rohan.cs@rvc.edu.in',
      now(),
      '{"full_name": "Rohan Kulkarni (Demo)"}'::jsonb,
      'authenticated',
      'authenticated'
    )
  on conflict (id) do nothing;

  insert into public.profiles (id, full_name, college_email, department, academic_year, semester, is_onboarded, is_demo, bio)
  values
    (demo_user_1, 'Ananya Rao (Demo)', 'demo.ananya.ec@rvc.edu.in', 'ECE', 3, 6, true, true, 'Demo account showcasing ECE lab gear and calculators.'),
    (demo_user_2, 'Rohan Kulkarni (Demo)', 'demo.rohan.cs@rvc.edu.in', 'CSE', 4, 7, true, true, 'Demo account sharing textbooks and project kits.')
  on conflict (id) do update set is_demo = true;

  select id into cat_calc from public.categories where slug = 'calculators';
  select id into cat_kits from public.categories where slug = 'project-kits';
  select id into cat_lab from public.categories where slug = 'lab-equipment';
  select id into cat_books from public.categories where slug = 'books-and-notes';
  select id into cat_comp from public.categories where slug = 'electronic-components';

  insert into public.listings (
    owner_id, category_id, subcategory, title, description, exchange_type,
    price, rental_price, rental_duration, condition, quantity, availability_status,
    department, semester, preferred_location, exchange_wishlist, is_demo
  )
  values
    (
      demo_user_1, cat_calc, 'Scientific Calculator',
      'Casio fx-991EX ClassWiz Scientific Calculator',
      'Used for 3 semesters, all buttons crisp and solar panel working cleanly. Includes protective slide cover.',
      'SELL', 700, null, null, 'Like New', 1, 'available',
      'ECE', 3, 'ECE Block Ground Floor', null, true
    ),
    (
      demo_user_1, cat_lab, 'Multimeter',
      'Mastech Digital Multimeter with Probes',
      'Available to borrow for lab internals and mini-project debugging. Please return with probes intact.',
      'BORROW', null, null, null, 'Good', 1, 'available',
      'ECE', 4, 'Main Library Foyer', null, true
    ),
    (
      demo_user_2, cat_kits, 'Arduino / IoT',
      'Arduino Uno R3 + Breadboard + Jumper Kit',
      'Complete kit with USB cable, 830-point breadboard, ultrasonic sensor, and jumper wires for semester projects.',
      'RENT', null, 120, 'per_week', 'Like New', 1, 'available',
      'CSE', 4, 'CSE Dept Atrium', null, true
    ),
    (
      demo_user_2, cat_books, 'Reference Textbook',
      'Operating System Concepts (Silberschatz) + Bound Notes',
      'Clean copy with minimal pencil highlights. Giving away free to a 4th or 5th sem student.',
      'DONATE', null, null, null, 'Good', 1, 'available',
      'CSE', 5, 'Mingos Food Court', null, true
    ),
    (
      demo_user_1, cat_comp, 'Sensors & Modules',
      'ESP32 DevKit + DHT11 + OLED Display Bundle',
      'Looking to swap this IoT bundle for an engineering drafter or Raspberry Pi Pico.',
      'EXCHANGE', null, null, null, 'Brand New', 1, 'available',
      'ECE', 5, 'IEM Auditorium Steps', 'Engineering Drafter or Raspberry Pi Pico', true
    ),
    (
      demo_user_2, cat_books, 'GATE Prep',
      'Looking to Buy: Digital Logic Design Textbook (Morris Mano)',
      'Need a pre-owned copy in readable condition for 3rd semester coursework.',
      'BUY', 350, null, null, 'Fair', 1, 'available',
      'CSE', 3, 'Main Library Steps', null, true
    );
end $$;
