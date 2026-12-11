-- views

-- every membership with its customer, plan, package, trainer and locker
CREATE VIEW vw_membership_details AS
SELECT m.membership_id,
       c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       c.phone,
       mp.plan_name,
       tp.package_name,
       s.first_name || ' ' || s.last_name AS trainer_name,
       l.locker_number,
       m.start_date,
       m.end_date,
       m.status,
       m.freeze_start_date,
       m.freeze_end_date,
       m.end_date - CURRENT_DATE AS days_left,
       get_membership_fee(m.membership_id) AS fee
FROM membership m
JOIN customer c         ON m.customer_id = c.customer_id
JOIN membership_plan mp ON m.plan_id = mp.plan_id
LEFT JOIN training_package tp ON m.package_id = tp.package_id
LEFT JOIN staff s             ON m.trainer_id = s.staff_id
LEFT JOIN locker l            ON m.locker_id = l.locker_id;

-- active memberships ending in the next 7 days (the front desk call list)
CREATE VIEW vw_expiring_memberships AS
SELECT membership_id, customer_name, phone, plan_name, end_date, days_left
FROM vw_membership_details
WHERE status = 'Active'
  AND end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 7;

-- every payment with the customer it belongs to (via membership or booking)
CREATE VIEW vw_payment_details AS
SELECT p.payment_id,
       c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       c.phone,
       CASE WHEN p.membership_id IS NOT NULL THEN 'Membership'
            ELSE 'Court booking'
       END AS payment_for,
       p.membership_id,
       p.booking_id,
       p.amount,
       p.payment_method,
       p.status,
       p.due_date,
       p.payment_date,
       s.first_name || ' ' || s.last_name AS received_by_name
FROM payment p
LEFT JOIN membership m    ON p.membership_id = m.membership_id
LEFT JOIN court_booking b ON p.booking_id = b.booking_id
JOIN customer c           ON c.customer_id = COALESCE(m.customer_id, b.customer_id)
LEFT JOIN staff s         ON p.received_by = s.staff_id;

-- payments that are past their due date
CREATE VIEW vw_overdue_payments AS
SELECT payment_id, customer_name, phone, payment_for, amount, due_date,
       CURRENT_DATE - due_date AS days_overdue
FROM vw_payment_details
WHERE status = 'Overdue';

-- today's court bookings, showing whether the player is a member or a guest
CREATE VIEW vw_todays_bookings AS
SELECT b.booking_id,
       b.court_number,
       b.start_time,
       b.end_time,
       c.first_name || ' ' || c.last_name AS customer_name,
       c.phone,
       CASE WHEN EXISTS (SELECT 1 FROM membership m
                         WHERE m.customer_id = c.customer_id
                           AND m.status IN ('Active', 'Frozen'))
            THEN 'Member'
            ELSE 'Guest'
       END AS customer_type,
       b.status
FROM court_booking b
JOIN customer c ON b.customer_id = c.customer_id
WHERE b.booking_date = CURRENT_DATE
  AND b.status <> 'Cancelled';

-- total paid per customer, gym and padel combined
CREATE VIEW vw_customer_total_paid AS
SELECT c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       (SELECT COALESCE(SUM(p.amount), 0)
        FROM payment p JOIN membership m ON p.membership_id = m.membership_id
        WHERE m.customer_id = c.customer_id AND p.status = 'Cleared') AS gym_paid,
       (SELECT COALESCE(SUM(p.amount), 0)
        FROM payment p JOIN court_booking b ON p.booking_id = b.booking_id
        WHERE b.customer_id = c.customer_id AND p.status = 'Cleared') AS padel_paid,
       get_customer_total_paid(c.customer_id) AS total_paid
FROM customer c;
