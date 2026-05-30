DO $$
DECLARE
    r RECORD;
    full_seq TEXT[];
    curr_seq TEXT[];
    curr_idx INT;
    stage TEXT;
    i INT;
    k INT;
    start_time TIMESTAMP;
    end_time TIMESTAMP;
    stage_time TIMESTAMP;
    progress_exists INT;
    resolved_status TEXT;
BEGIN
    FOR r IN SELECT job_id, job_type, completed_at, create_at FROM job_orders LOOP
        IF r.job_type = 'GATEIN' THEN
            full_seq := ARRAY['PENDING', 'IN_PROGRESS', 'PICKED_UP', 'GATE_CHECKED', 'COMPLETED'];
        ELSIF r.job_type = 'GATEOUT' THEN
            full_seq := ARRAY['PENDING', 'IN_PROGRESS', 'YARD_CHECKED', 'COMPLETED'];
        ELSE
            full_seq := ARRAY['PENDING', 'IN_PROGRESS', 'COMPLETED'];
        END IF;

        SELECT status INTO resolved_status FROM job_progress WHERE job_id = r.job_id ORDER BY completed_at DESC LIMIT 1;
        IF resolved_status IS NULL THEN
            resolved_status := 'PENDING';
        END IF;

        curr_idx := -1;
        FOR i IN 1..array_length(full_seq, 1) LOOP
            IF full_seq[i] = resolved_status THEN
                curr_idx := i;
            END IF;
        END LOOP;

        curr_seq := ARRAY[]::TEXT[];
        IF resolved_status = 'CANCELLED' THEN
            FOR i IN 1..(array_length(full_seq, 1) - 1) LOOP
                curr_seq := array_append(curr_seq, full_seq[i]);
            END LOOP;
            curr_seq := array_append(curr_seq, 'CANCELLED');
        ELSIF curr_idx != -1 THEN
            FOR i IN 1..curr_idx LOOP
                curr_seq := array_append(curr_seq, full_seq[i]);
            END LOOP;
        ELSE
            curr_seq := array_append(curr_seq, 'PENDING');
            IF resolved_status != 'PENDING' THEN
                curr_seq := array_append(curr_seq, resolved_status);
            END IF;
        END IF;

        start_time := r.create_at;
        SELECT completed_at INTO end_time FROM job_progress WHERE job_id = r.job_id AND status = 'COMPLETED';
        IF end_time IS NULL THEN
            IF resolved_status = 'COMPLETED' THEN
                end_time := start_time + INTERVAL '45 minutes';
            ELSE
                end_time := now();
            END IF;
        END IF;
        IF end_time < start_time THEN
            end_time := start_time + INTERVAL '30 minutes';
        END IF;

        k := array_length(curr_seq, 1) - 1;
        FOR i IN 1..array_length(curr_seq, 1) LOOP
            stage := curr_seq[i];
            IF k > 0 THEN
                stage_time := start_time + (end_time - start_time) * ((i - 1)::DOUBLE PRECISION / k::DOUBLE PRECISION);
            ELSE
                stage_time := start_time;
            END IF;

            SELECT COUNT(*) INTO progress_exists FROM job_progress WHERE job_id = r.job_id AND status = stage;
            IF progress_exists > 0 THEN
                UPDATE job_progress SET completed_at = stage_time WHERE job_id = r.job_id AND status = stage;
            ELSE
                INSERT INTO job_progress (progress_id, job_id, status, completed_at)
                VALUES (gen_random_uuid(), r.job_id, stage, stage_time);
            END IF;
        END LOOP;
    END LOOP;
END $$;
