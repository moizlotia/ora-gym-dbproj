-- drop old views and tables first so the script can be run again
DROP VIEW IF EXISTS vw_overdue_payments;
DROP VIEW IF EXISTS vw_payment_details;
DROP VIEW IF EXISTS vw_expiring_memberships;
DROP VIEW IF EXISTS vw_membership_details;
DROP VIEW IF EXISTS vw_todays_bookings;
DROP VIEW IF EXISTS vw_customer_total_paid;

DROP TABLE IF EXISTS payment;
DROP TABLE IF EXISTS court_booking;
DROP TABLE IF EXISTS membership;
DROP TABLE IF EXISTS locker;
DROP TABLE IF EXISTS staff;
DROP TABLE IF EXISTS training_package;
DROP TABLE IF EXISTS membership_plan;
DROP TABLE IF EXISTS customer;


-- tables

-- customer: gym members and padel guests
CREATE TABLE customer (
    customer_id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name         VARCHAR(50)  NOT NULL,
    last_name          VARCHAR(50)  NOT NULL,
    phone              VARCHAR(15)  NOT NULL,
    email              VARCHAR(100),
    address            VARCHAR(255),
    date_of_birth      DATE,
    gender             VARCHAR(10),
    registration_date  DATE         NOT NULL DEFAULT CURRENT_DATE,
    CONSTRAINT UC_Customer_Phone UNIQUE (phone),
    CONSTRAINT UC_Customer_Email UNIQUE (email),
    CONSTRAINT CHK_Customer_Gender CHECK (gender IN ('Male', 'Female', 'Other'))
);

-- membership_plan: daily, monthly, quarterly, half-yearly, yearly
CREATE TABLE membership_plan (
    plan_id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    plan_name      VARCHAR(20)    NOT NULL,
    duration_days  INT            NOT NULL,
    price          NUMERIC(10,2)  NOT NULL,
    CONSTRAINT UC_Plan_Name UNIQUE (plan_name),
    CONSTRAINT CHK_Plan_Name CHECK (plan_name IN ('Daily', 'Monthly', 'Quarterly', 'Half-Yearly', 'Yearly')),
    CONSTRAINT CHK_Plan_Duration CHECK (duration_days > 0),
    CONSTRAINT CHK_Plan_Price CHECK (price >= 0)
);

-- training_package: Silver, Gold, Platinum, One-on-One
CREATE TABLE training_package (
    package_id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    package_name        VARCHAR(20)    NOT NULL,
    description         VARCHAR(255),
    includes_diet_plan  BOOLEAN        NOT NULL DEFAULT FALSE,
    requires_trainer    BOOLEAN        NOT NULL DEFAULT FALSE,
    includes_locker     BOOLEAN        NOT NULL DEFAULT FALSE,
    price               NUMERIC(10,2)  NOT NULL,
    CONSTRAINT UC_Package_Name UNIQUE (package_name),
    CONSTRAINT CHK_Package_Name CHECK (package_name IN ('Silver', 'Gold', 'Platinum', 'One-on-One')),
    CONSTRAINT CHK_Package_Price CHECK (price >= 0)
);

-- staff: everyone who works at ORA, identified by role
-- the manager and receptionists also get a username and password to log in
CREATE TABLE staff (
    staff_id       INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name     VARCHAR(50)   NOT NULL,
    last_name      VARCHAR(50)   NOT NULL,
    phone          VARCHAR(15)   NOT NULL,
    role           VARCHAR(20)   NOT NULL,
    hire_date      DATE          NOT NULL DEFAULT CURRENT_DATE,
    username       VARCHAR(30),
    password_hash  VARCHAR(200),
    CONSTRAINT UC_Staff_Phone UNIQUE (phone),
    CONSTRAINT UC_Staff_Username UNIQUE (username),
    CONSTRAINT CHK_Staff_Role CHECK (role IN ('Manager', 'Trainer', 'Receptionist', 'Court Staff', 'Cleaning Staff', 'Cafe Staff')),
    -- only the manager and receptionists can have a login, and a username always needs a password
    CONSTRAINT CHK_Staff_Login CHECK ((username IS NULL AND password_hash IS NULL)
                                   OR (username IS NOT NULL AND password_hash IS NOT NULL
                                       AND role IN ('Manager', 'Receptionist')))
);

-- locker: status is the locker's condition only;
-- who holds a locker is shown by membership.locker_id
CREATE TABLE locker (
    locker_id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    locker_number  VARCHAR(10)  NOT NULL,
    status         VARCHAR(15)  NOT NULL DEFAULT 'In Service',
    CONSTRAINT UC_Locker_Number UNIQUE (locker_number),
    CONSTRAINT CHK_Locker_Status CHECK (status IN ('In Service', 'Out of Service'))
);

-- membership: a customer's subscription to a plan
-- package, trainer and locker are optional (partial participation)
CREATE TABLE membership (
    membership_id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id        INT          NOT NULL,
    plan_id            INT          NOT NULL,
    package_id         INT,
    trainer_id         INT,
    locker_id          INT,
    start_date         DATE         NOT NULL DEFAULT CURRENT_DATE,
    end_date           DATE         NOT NULL,
    status             VARCHAR(10)  NOT NULL DEFAULT 'Active',
    freeze_start_date  DATE,
    freeze_end_date    DATE,
    CONSTRAINT FK_Membership_Customer FOREIGN KEY (customer_id) REFERENCES customer(customer_id),
    CONSTRAINT FK_Membership_Plan     FOREIGN KEY (plan_id)     REFERENCES membership_plan(plan_id),
    CONSTRAINT FK_Membership_Package  FOREIGN KEY (package_id)  REFERENCES training_package(package_id),
    CONSTRAINT FK_Membership_Trainer  FOREIGN KEY (trainer_id)  REFERENCES staff(staff_id),
    CONSTRAINT FK_Membership_Locker   FOREIGN KEY (locker_id)   REFERENCES locker(locker_id),
    CONSTRAINT CHK_Membership_Status  CHECK (status IN ('Active', 'Frozen', 'Expired')),
    CONSTRAINT CHK_Membership_Dates   CHECK (end_date >= start_date),
    CONSTRAINT CHK_Membership_Freeze  CHECK (freeze_end_date IS NULL OR freeze_end_date >= freeze_start_date)
);

-- court_booking: a padel slot booked by a customer (member or guest)
-- overlapping bookings are blocked by trigger trg_check_court_overlap
CREATE TABLE court_booking (
    booking_id    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id   INT          NOT NULL,
    court_number  INT          NOT NULL,
    booking_date  DATE         NOT NULL,
    start_time    TIME         NOT NULL,
    end_time      TIME         NOT NULL,
    status        VARCHAR(10)  NOT NULL DEFAULT 'Booked',
    CONSTRAINT FK_Booking_Customer FOREIGN KEY (customer_id) REFERENCES customer(customer_id),
    CONSTRAINT CHK_Booking_Court   CHECK (court_number IN (1, 2)),
    CONSTRAINT CHK_Booking_Time    CHECK (end_time > start_time),
    CONSTRAINT CHK_Booking_Status  CHECK (status IN ('Booked', 'Completed', 'Cancelled'))
);

-- payment: money received for a membership or a court booking
CREATE TABLE payment (
    payment_id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    membership_id   INT,
    booking_id      INT,
    received_by     INT,
    amount          NUMERIC(10,2)  NOT NULL,
    payment_method  VARCHAR(10)    NOT NULL,
    due_date        DATE,
    payment_date    DATE,
    status          VARCHAR(15)    NOT NULL DEFAULT 'Pending',
    CONSTRAINT FK_Payment_Membership FOREIGN KEY (membership_id) REFERENCES membership(membership_id),
    CONSTRAINT FK_Payment_Booking    FOREIGN KEY (booking_id)    REFERENCES court_booking(booking_id),
    CONSTRAINT FK_Payment_Staff      FOREIGN KEY (received_by)   REFERENCES staff(staff_id),
    CONSTRAINT UC_Payment_Booking    UNIQUE (booking_id),
    CONSTRAINT CHK_Payment_Amount    CHECK (amount > 0),
    CONSTRAINT CHK_Payment_Method    CHECK (payment_method IN ('Cash', 'POS', 'Online')),
    CONSTRAINT CHK_Payment_Status    CHECK (status IN ('Pending', 'In Clearing', 'Cleared', 'Rejected', 'Reversed', 'Overdue')),
    -- a payment belongs to exactly one of: a membership or a court booking
    CONSTRAINT CHK_Payment_Target    CHECK ((membership_id IS NOT NULL AND booking_id IS NULL)
                                         OR (membership_id IS NULL AND booking_id IS NOT NULL))
);


-- indexes on the columns the app filters on most
CREATE INDEX idx_membership_end_date ON membership USING btree (end_date);
CREATE INDEX idx_booking_date ON court_booking USING btree (booking_date);
