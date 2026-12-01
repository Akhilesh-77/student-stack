-- Student Stack - Initial Seed Data
-- Run this after 001_initial_schema.sql and 002_storage_and_realtime.sql

-- 1. Platform Categories (Required)
insert into public.categories (name, slug, description, icon_name, accent_color, sort_order)
values
  ('Electronics', 'electronics', 'Oscilloscopes, power supplies, soldering stations, and general electronics gear.', 'Cpu', 'electric-blue', 1),
  ('Calculators', 'calculators', 'Scientific and graphing calculators such as Casio fx-991EX, fx-991CW, and TI series.', 'Calculator', 'mint-green', 2),
  ('Lab Equipment', 'lab-equipment', 'Multimeters, lab coats, vernier calipers, breadboard trainers, and safety gear.', 'FlaskConical', 'lavender', 3),
  ('Engineering Tools', 'engineering-tools', 'Drafters, drawing boards, geometry kits, workshop tools, and measuring instruments.', 'Wrench', 'navy', 4),
  ('Electronic Components', 'electronic-components', 'Resistors, sensors, jumper wires, logic ICs, motors, relays, and breadboards.', 'CircuitBoard', 'electric-blue', 5),
  ('Books and Notes', 'books-and-notes', 'Semester textbooks, reference books, GATE prep guides, and bound lab manuals.', 'BookOpen', 'mint-green', 6),
  ('Programming and Development', 'programming-and-development', 'Coding books, mechanical keyboards, USB hubs, and developer study accessories.', 'Code2', 'lavender', 7),
  ('Project Kits', 'project-kits', 'Arduino Uno, ESP32, Raspberry Pi, STM32, robotics chassis, and IoT starter kits.', 'Boxes', 'electric-blue', 8),
  ('Computer Accessories', 'computer-accessories', 'Laptop stands, chargers, mice, HDMI adapters, SSD enclosures, and cooling pads.', 'Laptop', 'navy', 9),
  ('Other Academic Resources', 'other-academic-resources', 'Stationery bundles, presentation clickers, graph sheets, and study essentials.', 'Package', 'mint-green', 10)
on conflict (slug) do update
set
  name = excluded.name,
  description = excluded.description,
  icon_name = excluded.icon_name,
  accent_color = excluded.accent_color,
  sort_order = excluded.sort_order;
