import "server-only";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "@/lib/password";

let dbInstance: DatabaseSync | null = null;

function getDbPath(): string {
  const dir = path.join(process.cwd(), ".data");
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, "student-stack.db");
}

export function getLocalDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const db = new DatabaseSync(getDbPath());
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    create table if not exists profiles (
      id text primary key,
      full_name text not null,
      college_email text not null unique,
      avatar_url text,
      department text,
      academic_year integer,
      semester integer,
      contact_preference text not null default 'in_app',
      bio text,
      is_onboarded integer not null default 1,
      is_suspended integer not null default 0,
      suspension_reason text,
      is_demo integer not null default 1,
      created_at text not null,
      updated_at text not null
    );

    create table if not exists demo_credentials (
      user_id text primary key references profiles(id) on delete cascade,
      username text not null unique,
      email text not null unique,
      password_hash text not null,
      created_at text not null
    );

    create table if not exists user_roles (
      id text primary key,
      user_id text not null references profiles(id) on delete cascade,
      role text not null check (role in ('student', 'moderator', 'admin')),
      created_at text not null,
      unique(user_id, role)
    );

    create table if not exists categories (
      id text primary key,
      name text not null unique,
      slug text not null unique,
      description text,
      icon_name text not null default 'Package',
      accent_color text not null default 'electric-purple',
      sort_order integer not null default 0,
      is_active integer not null default 1,
      created_at text not null,
      updated_at text not null
    );

    create table if not exists listings (
      id text primary key,
      owner_id text not null references profiles(id) on delete cascade,
      category_id text not null references categories(id) on delete restrict,
      subcategory text,
      title text not null,
      description text not null,
      exchange_type text not null check (exchange_type in ('BUY','SELL','RENT','BORROW','EXCHANGE','DONATE')),
      price real,
      rental_price real,
      rental_duration text,
      condition text not null,
      quantity integer not null default 1,
      availability_status text not null default 'available',
      department text,
      semester integer,
      preferred_location text not null,
      additional_instructions text,
      exchange_wishlist text,
      views_count integer not null default 0,
      is_demo integer not null default 1,
      created_at text not null,
      updated_at text not null
    );

    create table if not exists listing_images (
      id text primary key,
      listing_id text not null references listings(id) on delete cascade,
      storage_path text not null,
      public_url text not null,
      sort_order integer not null default 0,
      created_at text not null
    );

    create table if not exists requests (
      id text primary key,
      listing_id text not null references listings(id) on delete cascade,
      requester_id text not null references profiles(id) on delete cascade,
      owner_id text not null references profiles(id) on delete cascade,
      request_type text not null,
      message text not null,
      proposed_price real,
      proposed_duration text,
      expected_return_date text,
      return_confirmed_by_requester integer not null default 0,
      return_confirmed_by_owner integer not null default 0,
      returned_at text,
      requester_confirmed_completion integer not null default 0,
      owner_confirmed_completion integer not null default 0,
      status text not null default 'pending',
      rejection_reason text,
      accepted_at text,
      completed_at text,
      created_at text not null,
      updated_at text not null
    );

    create table if not exists conversations (
      id text primary key,
      listing_id text references listings(id) on delete set null,
      request_id text references requests(id) on delete set null,
      last_message_at text not null,
      created_at text not null,
      updated_at text not null
    );

    create table if not exists conversation_participants (
      conversation_id text not null references conversations(id) on delete cascade,
      user_id text not null references profiles(id) on delete cascade,
      last_read_at text not null,
      created_at text not null,
      primary key (conversation_id, user_id)
    );

    create table if not exists messages (
      id text primary key,
      conversation_id text not null references conversations(id) on delete cascade,
      sender_id text not null references profiles(id) on delete cascade,
      body text not null,
      is_read integer not null default 0,
      created_at text not null
    );

    create table if not exists saved_listings (
      id text primary key,
      user_id text not null references profiles(id) on delete cascade,
      listing_id text not null references listings(id) on delete cascade,
      created_at text not null,
      unique(user_id, listing_id)
    );

    create table if not exists reviews (
      id text primary key,
      request_id text not null references requests(id) on delete cascade,
      reviewer_id text not null references profiles(id) on delete cascade,
      reviewee_id text not null references profiles(id) on delete cascade,
      rating integer not null,
      comment text,
      created_at text not null,
      unique(request_id, reviewer_id)
    );

    create table if not exists notifications (
      id text primary key,
      user_id text not null references profiles(id) on delete cascade,
      type text not null,
      title text not null,
      body text not null,
      link_url text,
      metadata text not null default '{}',
      is_read integer not null default 0,
      created_at text not null
    );

    create table if not exists reports (
      id text primary key,
      reporter_id text not null references profiles(id) on delete cascade,
      reported_listing_id text references listings(id) on delete set null,
      reported_user_id text references profiles(id) on delete set null,
      reason text not null,
      details text not null,
      status text not null default 'open',
      admin_notes text,
      resolved_by text references profiles(id) on delete set null,
      resolved_at text,
      created_at text not null,
      updated_at text not null
    );

    create table if not exists search_history (
      id text primary key,
      user_id text not null references profiles(id) on delete cascade,
      query text not null,
      created_at text not null
    );
  `);

  seedInitialDemoData(db);
  dbInstance = db;
  return dbInstance;
}

function seedInitialDemoData(db: DatabaseSync) {
  const existingUsers = db
    .prepare("select count(*) as cnt from profiles")
    .get() as { cnt: number };

  if (existingUsers.cnt > 0) return;

  const now = new Date().toISOString();
  const daysAgo = (d: number) =>
    new Date(Date.now() - d * 86_400_000).toISOString();
  const hoursAgo = (h: number) =>
    new Date(Date.now() - h * 3_600_000).toISOString();

  // 1. Predefined Demo Users (salted scrypt hashes, NEVER plaintext!)
  const adminId = "00000000-0000-4000-8000-000000000001";
  const s1Id = "00000000-0000-4000-8000-000000000002";
  const s2Id = "00000000-0000-4000-8000-000000000003";
  const s3Id = "00000000-0000-4000-8000-000000000004";

  const insertProfile = db.prepare(`
    insert into profiles (id, full_name, college_email, department, academic_year, semester, bio, is_onboarded, is_demo, created_at, updated_at)
    values (?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)
  `);
  const insertCred = db.prepare(`
    insert into demo_credentials (user_id, username, email, password_hash, created_at)
    values (?, ?, ?, ?, ?)
  `);
  const insertRole = db.prepare(`
    insert into user_roles (id, user_id, role, created_at)
    values (?, ?, ?, ?)
  `);

  const users = [
    {
      id: adminId,
      name: "Campus Admin",
      email: "admin@rvc.edu.in",
      username: "admin",
      pass: "Admin@12345",
      role: "admin",
      dept: "CSE",
      year: 4,
      sem: 8,
      bio: "Student Stack Campus Coordinator & EVS Moderation Lead.",
      created: daysAgo(45),
    },
    {
      id: s1Id,
      name: "Aarav Menon",
      email: "student1@rvc.edu.in",
      username: "student1",
      pass: "Student@12345",
      role: "student",
      dept: "ECE",
      year: 3,
      sem: 6,
      bio: "ECE undergrad passionate about embedded systems, IoT kits, and sustainable campus sharing.",
      created: daysAgo(30),
    },
    {
      id: s2Id,
      name: "Diya Sharma",
      email: "student2@rvc.edu.in",
      username: "student2",
      pass: "Student@12345",
      role: "student",
      dept: "CSE",
      year: 4,
      sem: 7,
      bio: "Senior CSE mentor donating semester books and renting project hardware.",
      created: daysAgo(25),
    },
    {
      id: s3Id,
      name: "Karthik Rao",
      email: "student3@rvc.edu.in",
      username: "student3",
      pass: "Student@12345",
      role: "student",
      dept: "ME",
      year: 2,
      sem: 4,
      bio: "Mechanical engineering student sharing drafters, lab coats, and study guides.",
      created: daysAgo(18),
    },
  ];

  for (const u of users) {
    insertProfile.run(
      u.id,
      u.name,
      u.email,
      u.dept,
      u.year,
      u.sem,
      u.bio,
      u.created,
      now
    );
    insertCred.run(u.id, u.username, u.email, hashPassword(u.pass), u.created);
    insertRole.run(crypto.randomUUID(), u.id, u.role, u.created);
  }

  // 2. Categories
  const categories = [
    ["11111111-1111-4111-8111-000000000001", "Electronics", "electronics", "Oscilloscopes, power supplies, soldering stations, and electronics gear.", "Cpu", "cyan", 1],
    ["11111111-1111-4111-8111-000000000002", "Calculators", "calculators", "Scientific and graphing calculators such as Casio fx-991EX and fx-991CW.", "Calculator", "lime", 2],
    ["11111111-1111-4111-8111-000000000003", "Lab Equipment", "lab-equipment", "Multimeters, lab coats, vernier calipers, breadboard trainers, and safety gear.", "FlaskConical", "violet", 3],
    ["11111111-1111-4111-8111-000000000004", "Engineering Tools", "engineering-tools", "Mini drafters, drawing boards, geometry kits, and workshop instruments.", "Wrench", "orange", 4],
    ["11111111-1111-4111-8111-000000000005", "Electronic Components", "electronic-components", "Resistors, sensors, jumper wires, logic ICs, motors, and breadboards.", "CircuitBoard", "cyan", 5],
    ["11111111-1111-4111-8111-000000000006", "Books and Notes", "books-and-notes", "Semester textbooks, reference books, GATE guides, and bound lab manuals.", "BookOpen", "lime", 6],
    ["11111111-1111-4111-8111-000000000007", "Programming and Development", "programming-and-development", "Coding books, mechanical keyboards, USB hubs, and dev accessories.", "Code2", "violet", 7],
    ["11111111-1111-4111-8111-000000000008", "Project Kits", "project-kits", "Arduino Uno, ESP32, Raspberry Pi, STM32, robotics chassis, and IoT kits.", "Boxes", "coral", 8],
    ["11111111-1111-4111-8111-000000000009", "Computer Accessories", "computer-accessories", "Laptop stands, chargers, mice, HDMI adapters, and cooling pads.", "Laptop", "cyan", 9],
    ["11111111-1111-4111-8111-000000000010", "Other Academic Resources", "other-academic-resources", "Stationery bundles, presentation clickers, and study essentials.", "Package", "lime", 10],
  ];

  const insertCat = db.prepare(`
    insert into categories (id, name, slug, description, icon_name, accent_color, sort_order, is_active, created_at, updated_at)
    values (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  for (const c of categories) {
    insertCat.run(c[0], c[1], c[2], c[3], c[4], c[5], c[6], now, now);
  }

  // 3. Listings across all 6 modes + custom artwork
  const listingsData = [
    {
      id: "22222222-2222-4222-8222-000000000001",
      owner: s1Id,
      cat: categories[1][0],
      sub: "Scientific Calculator",
      title: "Casio fx-991EX ClassWiz Scientific Calculator",
      desc: "Crisp high-res natural textbook display, solar + battery powered, used carefully for 2 semesters. Includes protective hard slide cover and fresh battery.",
      type: "SELL",
      price: 450,
      rentalPrice: null,
      rentalDuration: null,
      cond: "Like New",
      status: "available",
      dept: "ECE",
      sem: 3,
      loc: "ECE Block Ground Floor",
      inst: "Meet between 1:00 PM and 2:00 PM near ECE notice board.",
      wish: null,
      views: 84,
      img: "/demo/calculator.svg",
      created: hoursAgo(4),
    },
    {
      id: "22222222-2222-4222-8222-000000000002",
      owner: s2Id,
      cat: categories[2][0],
      sub: "Digital Multimeter",
      title: "Mastech Digital Multimeter with Silicone Probes",
      desc: "Accurate voltage, current, continuity buzzer, and diode testing. Ideal for analog/digital electronics lab internals or two-week mini-project debugging.",
      type: "BORROW",
      price: null,
      rentalPrice: null,
      rentalDuration: null,
      cond: "Good",
      status: "available",
      dept: "ECE",
      sem: 4,
      loc: "Main Library Foyer",
      inst: "Free to borrow for up to 14 days. Please return probes neatly coiled.",
      wish: null,
      views: 112,
      img: "/demo/multimeter.svg",
      created: hoursAgo(9),
    },
    {
      id: "22222222-2222-4222-8222-000000000003",
      owner: s1Id,
      cat: categories[7][0],
      sub: "Arduino Starter Kit",
      title: "Arduino Uno R3 + 830-pt Breadboard + Sensor Kit",
      desc: "Complete semester project kit: genuine Uno R3, USB-B cable, HC-SR04 ultrasonic sensor, servo motor, LEDs, resistors, and 40 jumper wires.",
      type: "RENT",
      price: null,
      rentalPrice: 90,
      rentalDuration: "per_week",
      cond: "Like New",
      status: "available",
      dept: "CSE",
      sem: 4,
      loc: "CSE Dept Atrium",
      inst: "Weekly or monthly rental available for IoT & Experiential Learning projects.",
      wish: null,
      views: 96,
      img: "/demo/arduino.svg",
      created: daysAgo(1),
    },
    {
      id: "22222222-2222-4222-8222-000000000004",
      owner: s2Id,
      cat: categories[5][0],
      sub: "Core CS Textbooks",
      title: "Operating System Concepts + DAA Notes Bundle",
      desc: "Silberschatz OS textbook paired with clean spiral-bound DAA algorithms notes and past CIE question papers. Giving away free to juniors.",
      type: "DONATE",
      price: null,
      rentalPrice: null,
      rentalDuration: null,
      cond: "Good",
      status: "available",
      dept: "CSE",
      sem: 5,
      loc: "Mingos Food Court",
      inst: "Free handover on campus — message before coming so I bring the bundle.",
      wish: null,
      views: 141,
      img: "/demo/books.svg",
      created: daysAgo(2),
    },
    {
      id: "22222222-2222-4222-8222-000000000005",
      owner: s3Id,
      cat: categories[4][0],
      sub: "IoT & Displays",
      title: "ESP32 Wi-Fi DevKit + 0.96\" OLED + DHT11 Bundle",
      desc: "Pre-soldered ESP32 board tested with MicroPython and Arduino IDE, plus crisp I2C OLED display and temperature/humidity sensor.",
      type: "EXCHANGE",
      price: null,
      rentalPrice: null,
      rentalDuration: null,
      cond: "Brand New",
      status: "available",
      dept: "ECE",
      sem: 5,
      loc: "IEM Auditorium Steps",
      inst: "Happy to test with a power bank during campus swap.",
      wish: "Looking to swap for an Engineering Mini Drafter or Raspberry Pi Pico W",
      views: 68,
      img: "/demo/esp32.svg",
      created: daysAgo(2),
    },
    {
      id: "22222222-2222-4222-8222-000000000006",
      owner: s3Id,
      cat: categories[3][0],
      sub: "Engineering Drawing",
      title: "Omega Mini Drafter + Drawing Tube Carry Case",
      desc: "Sturdy metal-arm mini drafter with intact scale markings and waterproof blue sheet container. Used only during 1st-year CAED.",
      type: "SELL",
      price: 380,
      rentalPrice: null,
      rentalDuration: null,
      cond: "Like New",
      status: "available",
      dept: "ME",
      sem: 1,
      loc: "Mechanical Block Lobby",
      inst: "Available any afternoon after 3:30 PM.",
      wish: null,
      views: 53,
      img: "/demo/drafter.svg",
      created: daysAgo(3),
    },
    {
      id: "22222222-2222-4222-8222-000000000007",
      owner: s2Id,
      cat: categories[6][0],
      sub: "Keyboards & Dev",
      title: "75% Hot-Swappable Mechanical Keyboard (USB-C)",
      desc: "Compact tactile mechanical keyboard great for hackathons and hostel coding setups. Braided USB-C cable included.",
      type: "RENT",
      price: null,
      rentalPrice: 150,
      rentalDuration: "per_month",
      cond: "Like New",
      status: "available",
      dept: "CSE",
      sem: 6,
      loc: "New CSE Quadrangle",
      inst: "Available for 1-month or semester rental.",
      wish: null,
      views: 75,
      img: "/demo/keyboard.svg",
      created: daysAgo(4),
    },
    {
      id: "22222222-2222-4222-8222-000000000008",
      owner: s3Id,
      cat: categories[7][0],
      sub: "Single Board Computer",
      title: "Looking to Buy: Raspberry Pi 4 (4GB/8GB) Kit",
      desc: "Looking for a working Raspberry Pi 4 with power supply and heatsink for our 4th sem robotics & computer vision project.",
      type: "BUY",
      price: 3800,
      rentalPrice: null,
      rentalDuration: null,
      cond: "Good",
      status: "available",
      dept: "ME",
      sem: 4,
      loc: "RVCE Main Canteen",
      inst: "Can meet anytime between classes to test HDMI output and buy immediately.",
      wish: null,
      views: 49,
      img: "/demo/rpi.svg",
      created: daysAgo(5),
    },
    // Completed historical items so Impact & Exchange History show real completed rows
    {
      id: "22222222-2222-4222-8222-000000000009",
      owner: s2Id,
      cat: categories[1][0],
      sub: "Scientific Calculator",
      title: "Casio fx-82MS Scientific Calculator (Completed Handover)",
      desc: "Handed over cleanly to a 2nd semester student for engineering math exams.",
      type: "DONATE",
      price: null,
      rentalPrice: null,
      rentalDuration: null,
      cond: "Good",
      status: "completed",
      dept: "CSE",
      sem: 2,
      loc: "Main Library Foyer",
      inst: null,
      wish: null,
      views: 64,
      img: "/demo/calculator.svg",
      created: daysAgo(12),
    },
    {
      id: "22222222-2222-4222-8222-000000000010",
      owner: s1Id,
      cat: categories[0][0],
      sub: "Raspberry Pi",
      title: "Raspberry Pi 4 Model B Kit (Completed Rental)",
      desc: "Rented out for smart-campus IoT hackathon and returned in mint condition.",
      type: "RENT",
      price: null,
      rentalPrice: 200,
      rentalDuration: "per_week",
      cond: "Like New",
      status: "completed",
      dept: "ECE",
      sem: 6,
      loc: "ECE Block",
      inst: null,
      wish: null,
      views: 118,
      img: "/demo/rpi.svg",
      created: daysAgo(15),
    },
  ];

  const insertListing = db.prepare(`
    insert into listings (
      id, owner_id, category_id, subcategory, title, description, exchange_type,
      price, rental_price, rental_duration, condition, quantity, availability_status,
      department, semester, preferred_location, additional_instructions, exchange_wishlist,
      views_count, is_demo, created_at, updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  const insertImg = db.prepare(`
    insert into listing_images (id, listing_id, storage_path, public_url, sort_order, created_at)
    values (?, ?, ?, ?, 0, ?)
  `);

  for (const l of listingsData) {
    insertListing.run(
      l.id,
      l.owner,
      l.cat,
      l.sub,
      l.title,
      l.desc,
      l.type,
      l.price,
      l.rentalPrice,
      l.rentalDuration,
      l.cond,
      l.status,
      l.dept,
      l.sem,
      l.loc,
      l.inst,
      l.wish,
      l.views,
      l.created,
      l.created
    );
    insertImg.run(crypto.randomUUID(), l.id, l.img, l.img, l.created);
  }

  // 4. Requests (Pending + Completed)
  const req1Id = "33333333-3333-4333-8333-000000000001";
  const req2Id = "33333333-3333-4333-8333-000000000002";
  const req3Id = "33333333-3333-4333-8333-000000000003";

  db.prepare(`
    insert into requests (
      id, listing_id, requester_id, owner_id, request_type, message,
      proposed_price, proposed_duration, expected_return_date,
      return_confirmed_by_requester, return_confirmed_by_owner, returned_at,
      requester_confirmed_completion, owner_confirmed_completion,
      status, accepted_at, completed_at, created_at, updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req1Id,
    listingsData[8].id,
    s1Id,
    s2Id,
    "DONATE",
    "Hi Diya! Would love to collect this calculator for my lab partner in 2nd sem.",
    null,
    null,
    null,
    0,
    0,
    null,
    1,
    1,
    "completed",
    daysAgo(11),
    daysAgo(10),
    daysAgo(11),
    daysAgo(10)
  );

  db.prepare(`
    insert into requests (
      id, listing_id, requester_id, owner_id, request_type, message,
      proposed_price, proposed_duration, expected_return_date,
      return_confirmed_by_requester, return_confirmed_by_owner, returned_at,
      requester_confirmed_completion, owner_confirmed_completion,
      status, accepted_at, completed_at, created_at, updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req2Id,
    listingsData[9].id,
    s2Id,
    s1Id,
    "RENT",
    "Need the Raspberry Pi 4 kit for 1 week for our edge AI demo.",
    200,
    "1 week",
    daysAgo(7).slice(0, 10),
    1,
    1,
    daysAgo(7),
    1,
    1,
    "completed",
    daysAgo(14),
    daysAgo(7),
    daysAgo(14),
    daysAgo(7)
  );

  db.prepare(`
    insert into requests (
      id, listing_id, requester_id, owner_id, request_type, message,
      proposed_price, proposed_duration, expected_return_date,
      status, created_at, updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
  `).run(
    req3Id,
    listingsData[1].id,
    s1Id,
    s2Id,
    "BORROW",
    "Hey! Can I borrow your Mastech multimeter for two weeks for my analog electronics lab?",
    null,
    "2 weeks",
    new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10),
    hoursAgo(3),
    hoursAgo(3)
  );

  // 5. Reviews on completed exchanges
  db.prepare(`
    insert into reviews (id, request_id, reviewer_id, reviewee_id, rating, comment, created_at)
    values (?, ?, ?, ?, 5, ?, ?)
  `).run(
    crypto.randomUUID(),
    req1Id,
    s1Id,
    s2Id,
    "Super prompt meetup at the Library Foyer and calculator works great!",
    daysAgo(10)
  );
  db.prepare(`
    insert into reviews (id, request_id, reviewer_id, reviewee_id, rating, comment, created_at)
    values (?, ?, ?, ?, 5, ?, ?)
  `).run(
    crypto.randomUUID(),
    req2Id,
    s2Id,
    s1Id,
    "Well-maintained Raspberry Pi kit with all cables included. Smooth return!",
    daysAgo(7)
  );

  // 6. Conversation & Messages between student1 and student2
  const convId = "44444444-4444-4444-8444-000000000001";
  db.prepare(`
    insert into conversations (id, listing_id, request_id, last_message_at, created_at, updated_at)
    values (?, ?, ?, ?, ?, ?)
  `).run(convId, listingsData[1].id, req3Id, hoursAgo(1), hoursAgo(3), hoursAgo(1));

  db.prepare(`
    insert into conversation_participants (conversation_id, user_id, last_read_at, created_at)
    values (?, ?, ?, ?), (?, ?, ?, ?)
  `).run(convId, s1Id, hoursAgo(2), hoursAgo(3), convId, s2Id, hoursAgo(3), hoursAgo(3));

  db.prepare(`
    insert into messages (id, conversation_id, sender_id, body, is_read, created_at)
    values (?, ?, ?, ?, 1, ?), (?, ?, ?, ?, 0, ?)
  `).run(
    crypto.randomUUID(),
    convId,
    s1Id,
    "Hi Diya! Sent a borrow request for your Mastech multimeter for 2 weeks. Does tomorrow 1:15 PM at Library Foyer work?",
    hoursAgo(3),
    crypto.randomUUID(),
    convId,
    s2Id,
    "Hey Aarav! Yes, 1:15 PM at the Main Library Foyer works cleanly. I'll pack the fresh 9V battery too.",
    hoursAgo(1)
  );

  // 7. Saved listings & Notifications
  db.prepare(`
    insert into saved_listings (id, user_id, listing_id, created_at)
    values (?, ?, ?, ?), (?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    s1Id,
    listingsData[3].id,
    hoursAgo(5),
    crypto.randomUUID(),
    s2Id,
    listingsData[0].id,
    hoursAgo(6)
  );

  db.prepare(`
    insert into notifications (id, user_id, type, title, body, link_url, is_read, created_at)
    values (?, ?, 'new_message', ?, ?, ?, 0, ?), (?, ?, 'request_received', ?, ?, ?, 0, ?)
  `).run(
    crypto.randomUUID(),
    s1Id,
    "New message from Diya Sharma",
    "Hey Aarav! Yes, 1:15 PM at the Main Library Foyer works cleanly.",
    `/messages?c=${convId}`,
    hoursAgo(1),
    crypto.randomUUID(),
    s2Id,
    "New borrow request",
    "Aarav Menon requested to borrow Mastech Digital Multimeter with Probes.",
    "/requests/received",
    hoursAgo(3)
  );
}
