-- triggers

-- a customer can only have one active or frozen membership at a time
CREATE OR REPLACE FUNCTION check_current_membership()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status IN ('Active', 'Frozen') THEN
        IF EXISTS (SELECT 1
                   FROM membership
                   WHERE customer_id = NEW.customer_id
                     AND status IN ('Active', 'Frozen')
                     AND membership_id <> NEW.membership_id) THEN
            RAISE EXCEPTION 'This customer already has an active or frozen membership.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_one_current_membership
BEFORE INSERT OR UPDATE ON membership
FOR EACH ROW
EXECUTE FUNCTION check_current_membership();


-- only staff with the Trainer role can be assigned as a trainer,
-- and the One-on-One package must have a trainer
CREATE OR REPLACE FUNCTION check_membership_trainer()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_requires_trainer  BOOLEAN := FALSE;
    v_role              staff.role%TYPE;
BEGIN
    IF NEW.package_id IS NOT NULL THEN
        SELECT requires_trainer INTO v_requires_trainer
        FROM training_package
        WHERE package_id = NEW.package_id;
    END IF;

    IF v_requires_trainer AND NEW.trainer_id IS NULL THEN
        RAISE EXCEPTION 'The One-on-One package needs a trainer to be assigned.';
    END IF;

    IF NEW.trainer_id IS NOT NULL THEN
        SELECT role INTO v_role
        FROM staff
        WHERE staff_id = NEW.trainer_id;

        IF v_role IS NULL OR v_role <> 'Trainer' THEN
            RAISE EXCEPTION 'Staff member % is not a trainer.', NEW.trainer_id;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_check_trainer
BEFORE INSERT OR UPDATE OF trainer_id, package_id ON membership
FOR EACH ROW
EXECUTE FUNCTION check_membership_trainer();


-- lockers only come with packages that include one (Gold and above),
-- the locker must be in service, and one locker = one current member
CREATE OR REPLACE FUNCTION check_membership_locker()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_includes_locker  BOOLEAN := FALSE;
    v_locker_status    locker.status%TYPE;
BEGIN
    IF NEW.locker_id IS NOT NULL THEN
        IF NEW.package_id IS NOT NULL THEN
            SELECT includes_locker INTO v_includes_locker
            FROM training_package
            WHERE package_id = NEW.package_id;
        END IF;

        IF NOT v_includes_locker THEN
            RAISE EXCEPTION 'Lockers are only given with the Gold package and above.';
        END IF;

        SELECT status INTO v_locker_status
        FROM locker
        WHERE locker_id = NEW.locker_id;

        IF v_locker_status = 'Out of Service' THEN
            RAISE EXCEPTION 'This locker is out of service.';
        END IF;

        IF NEW.status IN ('Active', 'Frozen') AND EXISTS (
                SELECT 1
                FROM membership
                WHERE locker_id = NEW.locker_id
                  AND status IN ('Active', 'Frozen')
                  AND membership_id <> NEW.membership_id) THEN
            RAISE EXCEPTION 'This locker is already assigned to another member.';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_check_locker
BEFORE INSERT OR UPDATE ON membership
FOR EACH ROW
EXECUTE FUNCTION check_membership_locker();


-- two bookings on the same court cannot overlap in time
CREATE OR REPLACE FUNCTION check_court_overlap()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status <> 'Cancelled' AND EXISTS (
            SELECT 1
            FROM court_booking
            WHERE court_number = NEW.court_number
              AND booking_date = NEW.booking_date
              AND status <> 'Cancelled'
              AND booking_id <> NEW.booking_id
              AND start_time < NEW.end_time
              AND end_time > NEW.start_time) THEN
        RAISE EXCEPTION 'Court % is already booked on % between % and %.',
            NEW.court_number, NEW.booking_date, NEW.start_time, NEW.end_time;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_check_court_overlap
BEFORE INSERT OR UPDATE ON court_booking
FOR EACH ROW
EXECUTE FUNCTION check_court_overlap();


-- when money is received (In Clearing or Cleared), record the payment date
CREATE OR REPLACE FUNCTION set_payment_date()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status IN ('In Clearing', 'Cleared') AND NEW.payment_date IS NULL THEN
        NEW.payment_date := CURRENT_DATE;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_set_payment_date
BEFORE INSERT OR UPDATE OF status ON payment
FOR EACH ROW
EXECUTE FUNCTION set_payment_date();
