-- sample data
-- dummy values, and dates are relative to today so the dashboard always has data

INSERT INTO membership_plan (plan_name, duration_days, price) VALUES
('Daily',          1,   1500),
('Monthly',       30,  12000),
('Quarterly',     90,  33000),
('Half-Yearly',  180,  60000),
('Yearly',       365, 110000);

INSERT INTO training_package (package_name, description, includes_diet_plan, requires_trainer, includes_locker, price) VALUES
('Silver',     'Basic guidance on the gym floor',                    FALSE, FALSE, FALSE,  5000),
('Gold',       'Diet plan and basic workout plan, with a locker',    TRUE,  FALSE, TRUE,  10000),
('Platinum',   'Diet plan, nutrition and full workout plan, locker', TRUE,  FALSE, TRUE,  18000),
('One-on-One', 'A dedicated personal trainer, diet plan and locker', TRUE,  TRUE,  TRUE,  30000);

INSERT INTO staff (first_name, last_name, phone, role, hire_date) VALUES
('Hamza',  'Siddiqui', '03001110001', 'Trainer',        '2024-03-01'),
('Ayesha', 'Malik',    '03001110002', 'Trainer',        '2024-06-15'),
('Usman',  'Qureshi',  '03001110003', 'Trainer',        '2025-01-10'),
('Sana',   'Iqbal',    '03001110004', 'Receptionist',   '2024-02-01'),
('Faraz',  'Hussain',  '03001110005', 'Receptionist',   '2025-04-20'),
('Imran',  'Baig',     '03001110006', 'Court Staff',    '2024-08-05'),
('Nadia',  'Rehman',   '03001110007', 'Cleaning Staff', '2024-05-12'),
('Kamran', 'Shah',     '03001110008', 'Cafe Staff',     '2025-02-18'),
('Adeel',  'Khan',     '03001110009', 'Manager',        '2023-11-01');

-- login accounts: one for the manager (staff 9) and one for each front desk screen,
-- with the receptionist role (kept on the receptionist rows, staff 4 and 5)
-- passwords are stored as scrypt hashes, never as plain text
-- manager / Manager123, screen1 / Screen1Pass, screen2 / Screen2Pass
UPDATE staff SET username = 'manager', password_hash = 'scrypt$481a9060fa09639ff280bf2bdb7b1482$e8730fbdba3aecf2bfab8e3d6292f39540b0963eaed7c47152da44b8b893a39beb782692e173ac7357645c7e3a1d93591ac610b1b0cf95ab5a44fac9e7a70649' WHERE staff_id = 9;
UPDATE staff SET username = 'screen1', password_hash = 'scrypt$dda110ba1cdc1076f893c9edd80fb4dc$0922bad4ff483a6ac3298e0f6523450c8248ed46422c6fc57d26bd8dd8ce2987ce5046f3b20d8a3d9a5a81332fe8503b5adf1833bae931c49999b5692b81a989' WHERE staff_id = 4;
UPDATE staff SET username = 'screen2', password_hash = 'scrypt$f64e66000a5d9fb5d81e737c7fb07f4f$9c9f4e9aaae6f68ae55135d54b2499a862c9822e4de33a5fb90a7669967fc22617929b3d6a114a7fc833ece6843fcf1b27c0e96f659d3be3a30db262cd00d2e4' WHERE staff_id = 5;

INSERT INTO locker (locker_number, status) VALUES
('L01', 'In Service'), ('L02', 'In Service'), ('L03', 'In Service'), ('L04', 'In Service'),
('L05', 'In Service'), ('L06', 'In Service'), ('L07', 'In Service'), ('L08', 'In Service'),
('L09', 'Out of Service'), ('L10', 'In Service');

-- customers 1-14 are gym members, 15-20 are padel guests
INSERT INTO customer (first_name, last_name, phone, email, address, date_of_birth, gender, registration_date) VALUES
('Ali',     'Raza',     '03211230001', 'ali.raza@example.com',     'Block 2, PECHS, Karachi',        '1998-04-12', 'Male',   CURRENT_DATE - 200),
('Fatima',  'Noor',     '03211230002', 'fatima.noor@example.com',  'Block 6, PECHS, Karachi',        '2000-09-03', 'Female', CURRENT_DATE - 180),
('Bilal',   'Ahmed',    '03211230003', 'bilal.ahmed@example.com',  'Tariq Road, Karachi',            '1995-01-22', 'Male',   CURRENT_DATE - 150),
('Hira',    'Khan',     '03211230004', 'hira.khan@example.com',    'Bahadurabad, Karachi',           '1999-11-30', 'Female', CURRENT_DATE - 120),
('Zain',    'Abbas',    '03211230005', 'zain.abbas@example.com',   'Gulshan-e-Iqbal, Karachi',       '1997-06-18', 'Male',   CURRENT_DATE - 110),
('Mahnoor', 'Saeed',    '03211230006', 'mahnoor.s@example.com',    'DHA Phase 5, Karachi',           '2001-02-14', 'Female', CURRENT_DATE - 100),
('Omer',    'Farooq',   '03211230007', 'omer.farooq@example.com',  'Clifton Block 4, Karachi',       '1993-08-09', 'Male',   CURRENT_DATE - 1),
('Areeba',  'Javed',    '03211230008', 'areeba.j@example.com',     'Shahrah-e-Faisal, Karachi',      '1996-12-01', 'Female', CURRENT_DATE - 90),
('Saad',    'Mirza',    '03211230009', 'saad.mirza@example.com',   'Block 3, PECHS, Karachi',        '1990-03-27', 'Male',   CURRENT_DATE - 210),
('Iqra',    'Hassan',   '03211230010', 'iqra.hassan@example.com',  'Nursery, Karachi',               '2002-07-07', 'Female', CURRENT_DATE - 10),
('Taha',    'Ali',      '03211230011', 'taha.ali@example.com',     'Gulistan-e-Jauhar, Karachi',     '1994-10-15', 'Male',   CURRENT_DATE - 75),
('Maryam',  'Tariq',    '03211230012', 'maryam.t@example.com',     'Block 2, PECHS, Karachi',        '1998-05-21', 'Female', CURRENT_DATE - 35),
('Hassan',  'Qadir',    '03211230013', 'hassan.q@example.com',     'North Nazimabad, Karachi',       '1992-01-05', 'Male',   CURRENT_DATE - 155),
('Laiba',   'Asif',     '03211230014', 'laiba.asif@example.com',   'DHA Phase 6, Karachi',           '2000-04-19', 'Female', CURRENT_DATE - 20),
('Danish',  'Kamal',    '03211230015', NULL,                       NULL,                             NULL,         'Male',   CURRENT_DATE - 2),
('Rida',    'Fatima',   '03211230016', NULL,                       NULL,                             NULL,         'Female', CURRENT_DATE - 3),
('Faizan',  'Sheikh',   '03211230017', NULL,                       NULL,                             NULL,         'Male',   CURRENT_DATE - 1),
('Anam',    'Zahid',    '03211230018', NULL,                       NULL,                             NULL,         'Female', CURRENT_DATE - 4),
('Haris',   'Butt',     '03211230019', NULL,                       NULL,                             NULL,         'Male',   CURRENT_DATE - 2),
('Sara',    'Imran',    '03211230020', NULL,                       NULL,                             NULL,         'Female', CURRENT_DATE - 5);

-- plan_id: 1 Daily, 2 Monthly, 3 Quarterly, 4 Half-Yearly, 5 Yearly
-- package_id: 1 Silver, 2 Gold, 3 Platinum, 4 One-on-One
INSERT INTO membership (customer_id, plan_id, package_id, trainer_id, locker_id, start_date, end_date, status, freeze_start_date) VALUES
( 1, 2, 2,    NULL, 1,    CURRENT_DATE - 25,  CURRENT_DATE + 4,   'Active', NULL),
( 2, 5, 3,    NULL, 2,    CURRENT_DATE - 100, CURRENT_DATE + 264, 'Active', NULL),
( 3, 3, 4,    1,    3,    CURRENT_DATE - 10,  CURRENT_DATE + 79,  'Active', NULL),
( 4, 2, 1,    NULL, NULL, CURRENT_DATE - 27,  CURRENT_DATE + 2,   'Active', NULL),
( 5, 2, NULL, NULL, NULL, CURRENT_DATE - 70,  CURRENT_DATE - 41,  'Expired', NULL),
( 5, 2, NULL, NULL, NULL, CURRENT_DATE - 10,  CURRENT_DATE + 19,  'Active', NULL),
( 6, 4, 2,    NULL, 4,    CURRENT_DATE - 60,  CURRENT_DATE + 119, 'Frozen', CURRENT_DATE - 5),
( 7, 1, NULL, NULL, NULL, CURRENT_DATE,       CURRENT_DATE,       'Active', NULL),
( 8, 3, 1,    NULL, NULL, CURRENT_DATE - 85,  CURRENT_DATE + 4,   'Active', NULL),
( 9, 5, 4,    2,    5,    CURRENT_DATE - 200, CURRENT_DATE + 164, 'Active', NULL),
(10, 2, NULL, NULL, NULL, CURRENT_DATE - 5,   CURRENT_DATE + 24,  'Active', NULL),
(11, 2, NULL, NULL, NULL, CURRENT_DATE - 70,  CURRENT_DATE - 41,  'Expired', NULL),
(12, 3, 3,    NULL, 6,    CURRENT_DATE - 30,  CURRENT_DATE + 59,  'Active', NULL),
(13, 4, NULL, NULL, NULL, CURRENT_DATE - 150, CURRENT_DATE + 29,  'Active', NULL),
(14, 2, 2,    NULL, NULL, CURRENT_DATE - 15,  CURRENT_DATE + 14,  'Active', NULL);

INSERT INTO court_booking (customer_id, court_number, booking_date, start_time, end_time, status) VALUES
( 1, 1, CURRENT_DATE,     '18:00', '19:00', 'Booked'),
(15, 2, CURRENT_DATE,     '18:00', '19:30', 'Booked'),
(16, 1, CURRENT_DATE,     '20:00', '21:00', 'Booked'),
( 3, 1, CURRENT_DATE + 1, '19:00', '20:00', 'Booked'),
(17, 2, CURRENT_DATE + 1, '21:00', '22:00', 'Booked'),
( 9, 1, CURRENT_DATE + 2, '17:00', '18:00', 'Booked'),
(18, 2, CURRENT_DATE - 1, '18:00', '19:00', 'Completed'),
(12, 1, CURRENT_DATE - 3, '20:00', '21:00', 'Completed'),
(19, 2, CURRENT_DATE + 1, '18:00', '19:00', 'Cancelled'),
(20, 1, CURRENT_DATE - 2, '19:00', '20:00', 'Completed');

-- staff 4 and 5 are receptionists; online payments have no receiver
INSERT INTO payment (membership_id, booking_id, received_by, amount, payment_method, due_date, payment_date, status) VALUES
( 1, NULL, 4,    22000,  'POS',    CURRENT_DATE - 25,  CURRENT_DATE - 25,  'Cleared'),
( 2, NULL, NULL, 128000, 'Online', CURRENT_DATE - 100, CURRENT_DATE - 100, 'Cleared'),
( 3, NULL, 5,    63000,  'Cash',   CURRENT_DATE - 10,  CURRENT_DATE - 10,  'Cleared'),
( 4, NULL, 4,    17000,  'Cash',   CURRENT_DATE - 27,  CURRENT_DATE - 27,  'Cleared'),
( 5, NULL, 4,    12000,  'Cash',   CURRENT_DATE - 70,  CURRENT_DATE - 70,  'Cleared'),
( 6, NULL, 5,    12000,  'POS',    CURRENT_DATE - 10,  NULL,               'In Clearing'),
( 7, NULL, 4,    70000,  'POS',    CURRENT_DATE - 60,  CURRENT_DATE - 60,  'Cleared'),
( 8, NULL, 5,    1500,   'Cash',   CURRENT_DATE,       CURRENT_DATE,       'Cleared'),
( 9, NULL, NULL, 38000,  'Online', CURRENT_DATE - 85,  CURRENT_DATE - 85,  'Cleared'),
(10, NULL, 4,    140000, 'POS',    CURRENT_DATE - 200, CURRENT_DATE - 200, 'Cleared'),
(11, NULL, NULL, 12000,  'Online', CURRENT_DATE + 2,   NULL,               'Pending'),
(12, NULL, 5,    12000,  'Cash',   CURRENT_DATE - 70,  NULL,               'Rejected'),
(13, NULL, 4,    51000,  'POS',    CURRENT_DATE - 30,  CURRENT_DATE - 30,  'Cleared'),
(14, NULL, NULL, 60000,  'Online', CURRENT_DATE - 6,   NULL,               'Overdue'),
(15, NULL, 5,    22000,  'Cash',   CURRENT_DATE - 3,   NULL,               'Pending'),
(NULL, 1,  4,    6000,   'POS',    CURRENT_DATE,       CURRENT_DATE,       'Cleared'),
(NULL, 2,  4,    9000,   'Cash',   CURRENT_DATE,       CURRENT_DATE,       'Cleared'),
(NULL, 4,  NULL, 6000,   'Online', CURRENT_DATE + 1,   NULL,               'Pending'),
(NULL, 7,  5,    6000,   'Cash',   CURRENT_DATE - 1,   CURRENT_DATE - 1,   'Cleared'),
(NULL, 8,  5,    6000,   'POS',    CURRENT_DATE - 3,   CURRENT_DATE - 3,   'Cleared'),
(NULL, 10, 4,    6000,   'Cash',   CURRENT_DATE - 2,   CURRENT_DATE - 2,   'Cleared');

-- run once so statuses match today's date (e.g. payment 15 becomes Overdue)
CALL refresh_statuses();
