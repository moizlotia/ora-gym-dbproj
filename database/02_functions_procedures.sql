-- functions and procedures

-- total a customer has paid across both the gym and padel
-- (this is the question ORA cannot answer with two separate portals)
CREATE OR REPLACE FUNCTION get_customer_total_paid(p_customer_id INT)
RETURNS NUMERIC
LANGUAGE plpgsql
AS $$
DECLARE
    v_gym_total    NUMERIC;
    v_padel_total  NUMERIC;
BEGIN
    SELECT COALESCE(SUM(p.amount), 0)
    INTO v_gym_total
    FROM payment p
    JOIN membership m ON p.membership_id = m.membership_id
    WHERE m.customer_id = p_customer_id
      AND p.status = 'Cleared';

    SELECT COALESCE(SUM(p.amount), 0)
    INTO v_padel_total
    FROM payment p
    JOIN court_booking b ON p.booking_id = b.booking_id
    WHERE b.customer_id = p_customer_id
      AND p.status = 'Cleared';

    RETURN v_gym_total + v_padel_total;
END;
$$;

-- fee of a membership = plan price + package price (if any)
CREATE OR REPLACE FUNCTION get_membership_fee(p_membership_id INT)
RETURNS NUMERIC
LANGUAGE plpgsql
AS $$
DECLARE
    v_plan_price     membership_plan.price%TYPE;
    v_package_price  training_package.price%TYPE;
BEGIN
    SELECT mp.price, COALESCE(tp.price, 0)
    INTO v_plan_price, v_package_price
    FROM membership m
    JOIN membership_plan mp ON m.plan_id = mp.plan_id
    LEFT JOIN training_package tp ON m.package_id = tp.package_id
    WHERE m.membership_id = p_membership_id;

    RETURN v_plan_price + v_package_price;
END;
$$;


-- create a membership: the end date is worked out from the plan's duration
CREATE OR REPLACE PROCEDURE create_membership(
    p_customer_id  INT,
    p_plan_id      INT,
    p_package_id   INT,
    p_trainer_id   INT,
    p_locker_id    INT,
    p_start_date   DATE
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_duration  membership_plan.duration_days%TYPE;
BEGIN
    SELECT duration_days
    INTO STRICT v_duration
    FROM membership_plan
    WHERE plan_id = p_plan_id;

    INSERT INTO membership (customer_id, plan_id, package_id, trainer_id, locker_id,
                            start_date, end_date, status)
    VALUES (p_customer_id, p_plan_id, p_package_id, p_trainer_id, p_locker_id,
            p_start_date, p_start_date + v_duration - 1, 'Active');

    RAISE NOTICE 'Membership created for customer %', p_customer_id;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE EXCEPTION 'Membership plan % does not exist.', p_plan_id;
END;
$$;

-- freeze an active membership from a given date
CREATE OR REPLACE PROCEDURE freeze_membership(
    p_membership_id  INT,
    p_freeze_date    DATE
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_status  membership.status%TYPE;
BEGIN
    SELECT status
    INTO STRICT v_status
    FROM membership
    WHERE membership_id = p_membership_id;

    IF v_status <> 'Active' THEN
        RAISE EXCEPTION 'Only an active membership can be frozen (this one is %).', v_status;
    END IF;

    UPDATE membership
    SET status = 'Frozen',
        freeze_start_date = p_freeze_date,
        freeze_end_date = NULL
    WHERE membership_id = p_membership_id;

    RAISE NOTICE 'Membership % frozen from %', p_membership_id, p_freeze_date;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE EXCEPTION 'Membership % does not exist.', p_membership_id;
END;
$$;

-- unfreeze a membership: the end date moves forward by the days it was frozen
CREATE OR REPLACE PROCEDURE unfreeze_membership(
    p_membership_id  INT,
    p_unfreeze_date  DATE
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_status        membership.status%TYPE;
    v_freeze_start  membership.freeze_start_date%TYPE;
    v_days_frozen   INT;
BEGIN
    SELECT status, freeze_start_date
    INTO STRICT v_status, v_freeze_start
    FROM membership
    WHERE membership_id = p_membership_id;

    IF v_status <> 'Frozen' THEN
        RAISE EXCEPTION 'Only a frozen membership can be unfrozen (this one is %).', v_status;
    END IF;

    IF p_unfreeze_date < v_freeze_start THEN
        RAISE EXCEPTION 'Unfreeze date cannot be before the freeze date (%).', v_freeze_start;
    END IF;

    v_days_frozen := p_unfreeze_date - v_freeze_start;

    UPDATE membership
    SET status = 'Active',
        freeze_end_date = p_unfreeze_date,
        end_date = end_date + v_days_frozen
    WHERE membership_id = p_membership_id;

    RAISE NOTICE 'Membership % unfrozen and extended by % days', p_membership_id, v_days_frozen;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE EXCEPTION 'Membership % does not exist.', p_membership_id;
END;
$$;

-- book a padel court (overlaps are checked by trigger trg_check_court_overlap)
CREATE OR REPLACE PROCEDURE book_court(
    p_customer_id   INT,
    p_court_number  INT,
    p_booking_date  DATE,
    p_start_time    TIME,
    p_end_time      TIME
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_booking_date < CURRENT_DATE THEN
        RAISE EXCEPTION 'A court cannot be booked for a past date.';
    END IF;

    INSERT INTO court_booking (customer_id, court_number, booking_date, start_time, end_time, status)
    VALUES (p_customer_id, p_court_number, p_booking_date, p_start_time, p_end_time, 'Booked');

    RAISE NOTICE 'Court % booked on % from % to %', p_court_number, p_booking_date, p_start_time, p_end_time;
END;
$$;

-- record a payment for a membership or a court booking
CREATE OR REPLACE PROCEDURE record_payment(
    p_membership_id  INT,
    p_booking_id     INT,
    p_amount         NUMERIC,
    p_method         VARCHAR,
    p_status         VARCHAR,
    p_received_by    INT,
    p_due_date       DATE
)
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO payment (membership_id, booking_id, received_by, amount,
                         payment_method, due_date, status)
    VALUES (p_membership_id, p_booking_id, p_received_by, p_amount,
            p_method, p_due_date, p_status);

    RAISE NOTICE 'Payment of % recorded', p_amount;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'This court booking has already been paid for.';
    WHEN foreign_key_violation THEN
        RAISE EXCEPTION 'The membership, booking or staff member does not exist.';
END;
$$;

-- daily housekeeping, run when the dashboard opens:
-- expire finished memberships, mark late payments overdue, complete past bookings
CREATE OR REPLACE PROCEDURE refresh_statuses()
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE membership
    SET status = 'Expired'
    WHERE status = 'Active'
      AND end_date < CURRENT_DATE;

    UPDATE payment
    SET status = 'Overdue'
    WHERE status = 'Pending'
      AND due_date < CURRENT_DATE;

    UPDATE court_booking
    SET status = 'Completed'
    WHERE status = 'Booked'
      AND booking_date < CURRENT_DATE;
END;
$$;
