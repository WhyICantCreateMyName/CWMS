--
-- PostgreSQL database dump
--

\restrict 4x4ldAOCesg1B9oYrssSCFHg2td1plHSWEcISzg8YyvwHk22mNgdTFBBIxcPXWz

-- Dumped from database version 18.2
-- Dumped by pg_dump version 18.2

-- Started on 2026-04-14 05:30:35

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 239 (class 1255 OID 18862)
-- Name: fn_auth(character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_auth(p_username character varying) RETURNS TABLE(user_id uuid, username character varying, password_hash character varying, full_name character varying, email character varying, role jsonb, status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.user_id,
        u.username,
        u.password_hash,
        u.full_name,
        u.email,
        row_to_json(r.*)::jsonb as role,
        u.status
    FROM users u
    INNER JOIN roles r ON u.role_id = r.role_id
    WHERE u.username = p_username;
END;
$$;


--
-- TOC entry 297 (class 1255 OID 19029)
-- Name: fn_get_block(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_block(p_block_id integer) RETURNS TABLE(block_id integer, block_name character varying, weight_limit numeric, yard_id integer, status character varying, max_rows integer, max_bays integer, max_tiers integer, "position" integer[], block_exceptions jsonb)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        b.block_id,
        b.block_name,
        b.weight_limit,
        b.yard_id,
        b.status,
        b.max_rows,
        b.max_bays,
        b.max_tiers,
        b."position",
        COALESCE(
            (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        'FromBay', be.from_bay,
                        'ToBay', be.to_bay,
                        'FromRow', be.from_row,
                        'ToRow', be.to_row,
                        'FromTier', be.from_tier,
                        'ToTier', be.to_tier,
                        'Type', be.type
                    )
                )
                FROM block_exceptions be
                WHERE be.block_id = b.block_id
            ),
            '[]'::jsonb
        ) AS block_exceptions
    FROM public.blocks b
    WHERE b.block_id = p_block_id;
END;
$$;


--
-- TOC entry 258 (class 1255 OID 19030)
-- Name: fn_get_blocks(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_blocks(p_yard_id integer) RETURNS TABLE(block_id integer, block_name character varying, weight_limit numeric, yard_id integer, status character varying, max_rows integer, max_bays integer, max_tiers integer, "position" integer[], block_exceptions jsonb)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        b.block_id,
        b.block_name,
        b.weight_limit,
        b.yard_id,
        b.status,
        b.max_rows,
        b.max_bays,
        b.max_tiers,
        b."position",
        COALESCE(
            (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        'FromBay', be.from_bay,
                        'ToBay', be.to_bay,
                        'FromRow', be.from_row,
                        'ToRow', be.to_row,
                        'FromTier', be.from_tier,
                        'ToTier', be.to_tier,
                        'Type', be.type
                    )
                )
                FROM block_exceptions be
                WHERE be.block_id = b.block_id
            ),
            '[]'::jsonb
        ) AS block_exceptions
    FROM public.blocks b
    WHERE (p_yard_id IS NULL OR b.yard_id = p_yard_id)
    ORDER BY b.block_name;
END;
$$;


--
-- TOC entry 298 (class 1255 OID 27199)
-- Name: fn_get_blocks_occupancy(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_blocks_occupancy(p_yard_id integer DEFAULT NULL::integer) RETURNS TABLE(block_id integer, block_name character varying, yard_id integer, status character varying, max_bays integer, max_rows integer, max_tiers integer, preferred_size_teu numeric, disabled_exceptions jsonb, container_counts jsonb)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT
        b.block_id,
        b.block_name,
        b.yard_id,
        b.status,
        b.max_bays,
        b.max_rows,
        b.max_tiers,
        b.preferred_size_teu,

        -- Các vùng DISABLED, nén vào JSON array
        -- Mỗi phần tử: { FromBay, ToBay, FromRow, ToRow, FromTier, ToTier }
        COALESCE(
            (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        'FromBay',  be.from_bay,
                        'ToBay',    be.to_bay,
                        'FromRow',  be.from_row,
                        'ToRow',    be.to_row,
                        'FromTier', be.from_tier,
                        'ToTier',   be.to_tier
                    )
                )
                FROM block_exceptions be
                WHERE be.block_id = b.block_id
                  AND UPPER(be.type) = 'DISABLED'
            ),
            '[]'::jsonb
        ) AS disabled_exceptions,

        -- Số container đang IN_YARD, phân nhóm theo size_type của container
        -- Backend sẽ dùng size_type để quy đổi TEU (20ft=1, 40ft+=2)
        COALESCE(
            (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        'SizeType', grp.size_type,
                        'Count',    grp.cnt
                    )
                )
                FROM (
                    SELECT c.size_type, COUNT(*)::BIGINT AS cnt
                    FROM inventory_ledger il
                    JOIN containers c ON il.iso_code = c.iso_code
                    WHERE il.block_id = b.block_id
                      AND il.status = 'IN_YARD'
                    GROUP BY c.size_type
                ) grp
            ),
            '[]'::jsonb
        ) AS container_counts

    FROM public.blocks b
    WHERE (p_yard_id IS NULL OR b.yard_id = p_yard_id)
      AND b.status = 'Active'
    ORDER BY b.block_name;
END; $$;


--
-- TOC entry 267 (class 1255 OID 18882)
-- Name: fn_get_cargo_type(smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_cargo_type(p_type_id smallint) RETURNS TABLE(type_id smallint, type_name character varying, status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    SELECT c.type_id, c.type AS type_name, c.status
    FROM cargo_types c
    WHERE c.type_id = p_type_id;
END;
$$;


--
-- TOC entry 288 (class 1255 OID 18881)
-- Name: fn_get_cargo_types(integer, integer, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_cargo_types(p_page integer DEFAULT 1, p_limit integer DEFAULT 10, p_keyword character varying DEFAULT NULL::character varying, p_status character varying DEFAULT 'Active'::character varying) RETURNS TABLE(total_count bigint, type_id smallint, type_name character varying, status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    WITH filtered_types AS (
        SELECT c.type_id, c.type AS type_name, c.status, c.create_at
        FROM cargo_types c
        WHERE (p_status IS NULL OR c.status = p_status)
          AND (p_keyword IS NULL OR c.type ILIKE '%' || p_keyword || '%')
    )
    SELECT 
        (SELECT COUNT(*) FROM filtered_types) AS total_count,
        ft.type_id, 
        ft.type_name, 
        ft.status
    FROM filtered_types ft
    ORDER BY ft.create_at desc
    OFFSET (p_page - 1) * p_limit
    LIMIT p_limit;
END;
$$;


--
-- TOC entry 290 (class 1255 OID 18980)
-- Name: fn_get_container(character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_container(p_container_id character varying) RETURNS TABLE(iso_code character varying, size_type character varying, tare_weight numeric, max_payload numeric, state character varying, status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    SELECT c.iso_code, c.size_type, c.tare_weight, c.max_payload, c.state, c.status
    FROM containers c
    WHERE c.container_id = p_container_id;
END;
$$;


--
-- TOC entry 293 (class 1255 OID 18997)
-- Name: fn_get_containers(integer, integer, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_containers(p_page integer DEFAULT 1, p_limit integer DEFAULT 10, p_keyword character varying DEFAULT NULL::character varying, p_state character varying DEFAULT NULL::character varying, p_status character varying DEFAULT 'Active'::character varying) RETURNS TABLE(total_count bigint, iso_code character varying, size_type character varying, tare_weight numeric, max_payload numeric, state character varying, status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    WITH filtered_containers AS (
        SELECT c.iso_code, c.size_type, c.tare_weight, c.max_payload, c.state, c.status
        FROM containers c
        WHERE (p_status IS NULL OR c.status = p_status)
          AND (p_state IS NULL OR c.state = p_state)
          AND (p_keyword IS NULL OR c.iso_code ILIKE '%' || p_keyword || '%')
    )
    SELECT 
        (SELECT COUNT(*) FROM filtered_containers) AS total_count,
        fc.iso_code, 
        fc.size_type, 
        fc.tare_weight, 
        fc.max_payload, 
        fc.state, 
        fc.status
    FROM filtered_containers fc
    ORDER BY fc.iso_code
    OFFSET (p_page - 1) * p_limit
    LIMIT p_limit;
END;
$$;


--
-- TOC entry 279 (class 1255 OID 18919)
-- Name: fn_get_contract(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_contract(p_contract_id uuid) RETURNS TABLE(contract_id uuid, contract_number character varying, start_date date, end_date date, lolo_20ft_fee numeric, lolo_40ft_fee numeric, lolo_45ft_fee numeric, free_days integer, tier1_max_day integer, tier1_fee numeric, tier2_max_day integer, tier2_fee numeric, tier3_fee numeric, reefer_power_fee numeric, status character varying, create_at timestamp with time zone, customer jsonb)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    SELECT 
        c.contract_id, 
        c.contract_number, 
        c.start_date, 
        c.end_date, 
        c.lolo_20ft_fee, 
        c.lolo_40ft_fee,
		c.lolo_45ft_fee,
        c.free_days, 
        c.tier1_max_day, 
        c.tier1_fee, 
        c.tier2_max_day, 
        c.tier2_fee, 
        c.tier3_fee, 
        c.reefer_power_fee, 
        c.status,
		c.create_at,
        row_to_json(cu.*)::JSONB AS customer
    FROM contracts c
    LEFT JOIN customers cu ON c.customer_id = cu.customer_id
    WHERE c.contract_id = p_contract_id;
END;
$$;


--
-- TOC entry 278 (class 1255 OID 18918)
-- Name: fn_get_contracts(integer, integer, character varying, uuid, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_contracts(p_page integer DEFAULT 1, p_limit integer DEFAULT 10, p_keyword character varying DEFAULT NULL::character varying, p_customer_id uuid DEFAULT NULL::uuid, p_status character varying DEFAULT 'Active'::character varying) RETURNS TABLE(total_count bigint, contract_id uuid, contract_number character varying, start_date date, end_date date, lolo_20ft_fee numeric, lolo_40ft_fee numeric, lolo_45ft_fee numeric, free_days integer, tier1_max_day integer, tier1_fee numeric, tier2_max_day integer, tier2_fee numeric, tier3_fee numeric, reefer_power_fee numeric, status character varying, create_at timestamp with time zone, customer jsonb)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    WITH filtered_contracts AS (
        SELECT 
            c.contract_id, c.customer_id, c.contract_number, c.start_date, c.end_date,
            c.lolo_20ft_fee, c.lolo_40ft_fee, c.lolo_45ft_fee, c.free_days, c.tier1_max_day, 
            c.tier1_fee, c.tier2_max_day, c.tier2_fee, c.tier3_fee, c.reefer_power_fee, c.status, c.create_at
        FROM contracts c
        WHERE (p_status IS NULL OR c.status = p_status)
          AND (p_customer_id IS NULL OR c.customer_id = p_customer_id)
          AND (p_keyword IS NULL OR c.contract_number ILIKE '%' || p_keyword || '%')
    )
    SELECT 
        (SELECT COUNT(*) FROM filtered_contracts) AS total_count,
        fc.contract_id, 
        fc.contract_number, 
        fc.start_date, 
        fc.end_date, 
        fc.lolo_20ft_fee, 
        fc.lolo_40ft_fee, 
        fc.lolo_45ft_fee, 
        fc.free_days, 
        fc.tier1_max_day, 
        fc.tier1_fee, 
        fc.tier2_max_day, 
        fc.tier2_fee, 
        fc.tier3_fee, 
        fc.reefer_power_fee, 
        fc.status,
		fc.create_at,
        row_to_json(cu.*)::JSONB AS customer
    FROM filtered_contracts fc
    LEFT JOIN customers cu ON fc.customer_id = cu.customer_id
    ORDER BY fc.contract_number
    OFFSET (p_page - 1) * p_limit
    LIMIT p_limit;
END;
$$;


--
-- TOC entry 265 (class 1255 OID 18892)
-- Name: fn_get_customer(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_customer(p_customer_id uuid) RETURNS TABLE(customer_id uuid, email character varying, phone character varying, company_name character varying, tax_code character varying, status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    SELECT c.customer_id, c.email, c.phone, c.company_name, c.tax_code, c.status
    FROM customers c
    WHERE c.customer_id = p_customer_id;
END;
$$;


--
-- TOC entry 264 (class 1255 OID 18891)
-- Name: fn_get_customers(integer, integer, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_customers(p_page integer DEFAULT 1, p_limit integer DEFAULT 10, p_keyword character varying DEFAULT NULL::character varying, p_status character varying DEFAULT 'Active'::character varying) RETURNS TABLE(total_count bigint, customer_id uuid, email character varying, phone character varying, company_name character varying, tax_code character varying, status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    WITH filtered_customers AS (
        SELECT c.customer_id, c.email, c.phone, c.company_name, c.tax_code, c.status
        FROM customers c
        WHERE (p_status IS NULL OR c.status = p_status)
          AND (p_keyword IS NULL OR 
               c.company_name ILIKE '%' || p_keyword || '%' OR 
               c.tax_code ILIKE '%' || p_keyword || '%' OR
               c.email ILIKE '%' || p_keyword || '%')
    )
    SELECT 
        (SELECT COUNT(*) FROM filtered_customers) AS total_count,
        fc.customer_id, 
        fc.email, 
        fc.phone, 
        fc.company_name, 
        fc.tax_code, 
        fc.status
    FROM filtered_customers fc
    ORDER BY fc.company_name
    OFFSET (p_page - 1) * p_limit
    LIMIT p_limit;
END;
$$;


--
-- TOC entry 281 (class 1255 OID 18921)
-- Name: fn_get_invoice(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_invoice(p_invoice_id uuid) RETURNS TABLE(invoice_id uuid, invoice_number character varying, contract_id uuid, customer_id uuid, period_start date, period_end date, issue_date date, due_date date, subtotal numeric, vat_rate numeric, vat_amount numeric, total_amount numeric, status character varying, pdf_url character varying, lines jsonb)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    SELECT 
        i.invoice_id, i.invoice_number, i.contract_id, i.customer_id,
        i.period_start, i.period_end, i.issue_date, i.due_date,
        i.subtotal, i.vat_rate, i.vat_amount, i.total_amount, 
        i.status, i.pdf_url,
        COALESCE(
            (SELECT jsonb_agg(row_to_json(il.*)) 
             FROM invoice_lines il 
             WHERE il.invoice_id = i.invoice_id), 
            '[]'::jsonb
        ) AS lines
    FROM invoices i
    WHERE i.invoice_id = p_invoice_id;
END;
$$;


--
-- TOC entry 280 (class 1255 OID 18920)
-- Name: fn_get_invoices(integer, integer, uuid, uuid, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_invoices(p_page integer DEFAULT 1, p_limit integer DEFAULT 10, p_customer_id uuid DEFAULT NULL::uuid, p_contract_id uuid DEFAULT NULL::uuid, p_status character varying DEFAULT NULL::character varying) RETURNS TABLE(total_count bigint, invoice_id uuid, invoice_number character varying, contract_id uuid, customer_id uuid, period_start date, period_end date, issue_date date, due_date date, subtotal numeric, vat_rate numeric, vat_amount numeric, total_amount numeric, status character varying, pdf_url character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    WITH filtered_invoices AS (
        SELECT i.* FROM invoices i
        WHERE (p_status IS NULL OR i.status = p_status)
          AND (p_customer_id IS NULL OR i.customer_id = p_customer_id)
          AND (p_contract_id IS NULL OR i.contract_id = p_contract_id)
    )
    SELECT 
        (SELECT COUNT(*) FROM filtered_invoices) AS total_count,
        fi.invoice_id, fi.invoice_number, fi.contract_id, fi.customer_id,
        fi.period_start, fi.period_end, fi.issue_date, fi.due_date,
        fi.subtotal, fi.vat_rate, fi.vat_amount, fi.total_amount, 
        fi.status, fi.pdf_url
    FROM filtered_invoices fi
    ORDER BY fi.issue_date DESC, fi.invoice_number DESC
    OFFSET (p_page - 1) * p_limit
    LIMIT p_limit;
END;
$$;


--
-- TOC entry 274 (class 1255 OID 18914)
-- Name: fn_get_job_order(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_job_order(p_job_id uuid) RETURNS TABLE(job_id uuid, job_type character varying, status character varying, e_pod_url character varying, completed_at timestamp with time zone, container jsonb, driver jsonb, vehicle jsonb)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    SELECT 
        j.job_id, 
        j.job_type, 
        j.status, 
        j.e_pod_url, 
        j.completed_at,
        row_to_json(c.*)::JSONB AS container,
        row_to_json(u.*)::JSONB AS driver,
        row_to_json(v.*)::JSONB AS vehicle
    FROM job_orders j
    LEFT JOIN containers c ON j.iso_code = c.iso_code
    LEFT JOIN users u ON j.driver_id = u.user_id
    LEFT JOIN vehicles v ON j.vehicle_id = v.vehicle_id
    WHERE j.job_id = p_job_id;
END;
$$;


--
-- TOC entry 273 (class 1255 OID 18913)
-- Name: fn_get_job_orders(integer, integer, character varying, uuid, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_job_orders(p_page integer DEFAULT 1, p_limit integer DEFAULT 10, p_iso_code character varying DEFAULT NULL::character varying, p_driver_id uuid DEFAULT NULL::uuid, p_status character varying DEFAULT NULL::character varying) RETURNS TABLE(total_count bigint, job_id uuid, job_type character varying, status character varying, e_pod_url character varying, completed_at timestamp with time zone, container jsonb, driver jsonb, vehicle jsonb)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    WITH filtered_jobs AS (
        SELECT 
            j.job_id, j.iso_code, j.driver_id, j.vehicle_id, 
            j.job_type, j.status, j.e_pod_url, j.completed_at
        FROM job_orders j
        WHERE (p_status IS NULL OR j.status = p_status)
          AND (p_driver_id IS NULL OR j.driver_id = p_driver_id)
          AND (p_iso_code IS NULL OR j.iso_code ILIKE '%' || p_iso_code || '%')
    )
    SELECT 
        (SELECT COUNT(*) FROM filtered_jobs) AS total_count,
        fj.job_id, 
        fj.job_type, 
        fj.status, 
        fj.e_pod_url, 
        fj.completed_at,
        row_to_json(c.*)::JSONB AS container,
        row_to_json(u.*)::JSONB AS driver,
        row_to_json(v.*)::JSONB AS vehicle
    FROM filtered_jobs fj
    LEFT JOIN containers c ON fj.iso_code = c.iso_code
    LEFT JOIN users u ON fj.driver_id = u.user_id
    LEFT JOIN vehicles v ON fj.vehicle_id = v.vehicle_id
    ORDER BY fj.completed_at DESC NULLS FIRST, fj.job_id
    OFFSET (p_page - 1) * p_limit
    LIMIT p_limit;
END;
$$;


--
-- TOC entry 285 (class 1255 OID 18925)
-- Name: fn_get_user(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_user(p_user_id uuid) RETURNS TABLE(user_id uuid, username character varying, full_name character varying, email character varying, phone character varying, license_class character varying, status character varying, create_at timestamp with time zone, role jsonb)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    SELECT 
        u.user_id, 
        u.username, 
        u.full_name, 
        u.email, 
        u.phone, 
        u.license_class, 
        u.status, 
        u.create_at,
        row_to_json(r.*)::JSONB AS role
    FROM users u
    LEFT JOIN roles r ON u.role_id = r.role_id
    WHERE u.user_id = p_user_id;
END;
$$;


--
-- TOC entry 255 (class 1255 OID 18928)
-- Name: fn_get_user_info(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_user_info(p_user_id uuid) RETURNS TABLE(user_id uuid, username character varying, password_hash character varying, full_name character varying, email character varying, role jsonb, status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.user_id,
        u.username,
        u.password_hash,
        u.full_name,
        u.email,
        row_to_json(r.*)::jsonb as role,
        u.status
    FROM users u
    INNER JOIN roles r ON u.role_id = r.role_id
    WHERE u.user_id = p_user_id;
END;
$$;


--
-- TOC entry 284 (class 1255 OID 18924)
-- Name: fn_get_users(integer, integer, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_users(p_page integer DEFAULT 1, p_limit integer DEFAULT 10, p_keyword character varying DEFAULT NULL::character varying, p_status character varying DEFAULT NULL::character varying) RETURNS TABLE(total_count bigint, user_id uuid, username character varying, full_name character varying, email character varying, phone character varying, license_class character varying, status character varying, create_at timestamp with time zone, role jsonb)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    WITH filtered_users AS (
        SELECT u.user_id, u.username, u.full_name, u.email, u.phone, u.license_class, u.status, u.create_at, u.role_id
        FROM users u
        WHERE (p_status IS NULL OR u.status = p_status)
          AND (p_keyword IS NULL OR 
               u.username ILIKE '%' || p_keyword || '%' OR 
               u.full_name ILIKE '%' || p_keyword || '%' OR 
               u.email ILIKE '%' || p_keyword || '%')
    )
    SELECT 
        (SELECT COUNT(*) FROM filtered_users) AS total_count,
        fu.user_id, 
        fu.username, 
        fu.full_name, 
        fu.email, 
        fu.phone, 
        fu.license_class, 
        fu.status, 
        fu.create_at,
        row_to_json(r.*)::JSONB AS role
    FROM filtered_users fu
    LEFT JOIN roles r ON fu.role_id = r.role_id
    ORDER BY fu.username
    OFFSET (p_page - 1) * p_limit
    LIMIT p_limit;
END;
$$;


--
-- TOC entry 260 (class 1255 OID 18887)
-- Name: fn_get_vehicle(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_vehicle(p_vehicle_id integer) RETURNS TABLE(vehicle_id integer, license_plate character varying, vehicle_type character varying, is_internal boolean, status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    SELECT v.vehicle_id, v.license_plate, v.vehicle_type, v.is_internal, v.status
    FROM vehicles v
    WHERE v.vehicle_id = p_vehicle_id;
END;
$$;


--
-- TOC entry 268 (class 1255 OID 18886)
-- Name: fn_get_vehicles(integer, integer, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_vehicles(p_page integer DEFAULT 1, p_limit integer DEFAULT 10, p_keyword character varying DEFAULT NULL::character varying, p_status character varying DEFAULT 'Active'::character varying) RETURNS TABLE(total_count bigint, vehicle_id integer, license_plate character varying, vehicle_type character varying, is_internal boolean, status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    WITH filtered_vehicles AS (
        SELECT v.vehicle_id, v.license_plate, v.vehicle_type, v.is_internal, v.status
        FROM vehicles v
        WHERE (p_status IS NULL OR v.status = p_status)
          AND (p_keyword IS NULL OR v.license_plate ILIKE '%' || p_keyword || '%')
    )
    SELECT 
        (SELECT COUNT(*) FROM filtered_vehicles) AS total_count,
        fv.vehicle_id, 
        fv.license_plate, 
        fv.vehicle_type, 
        fv.is_internal, 
        fv.status
    FROM filtered_vehicles fv
    ORDER BY fv.license_plate
    OFFSET (p_page - 1) * p_limit
    LIMIT p_limit;
END;
$$;


--
-- TOC entry 240 (class 1255 OID 19007)
-- Name: fn_get_yard(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_yard(p_yard_id integer) RETURNS TABLE(yard_id integer, yard_name character varying, address character varying, status character varying, relative_2d_map_url character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    SELECT y.*
    FROM yards y
    WHERE y.yard_id = p_yard_id;
END;
$$;


--
-- TOC entry 294 (class 1255 OID 19005)
-- Name: fn_get_yards(integer, integer, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_get_yards(p_page integer DEFAULT 1, p_limit integer DEFAULT 10, p_keyword character varying DEFAULT NULL::character varying, p_status character varying DEFAULT 'Active'::character varying) RETURNS TABLE(total_count bigint, yard_id integer, yard_name character varying, address character varying, status character varying, relative_2d_map_url character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY 
    WITH filtered_yards AS (
        SELECT y.*
        FROM yards y
        WHERE (p_status IS NULL OR y.status = p_status)
          AND (p_keyword IS NULL OR y.yard_name ILIKE '%' || p_keyword || '%')
    )
    SELECT 
        (SELECT COUNT(*) FROM filtered_yards),
        fy.*
    FROM filtered_yards fy
    ORDER BY fy.yard_name
    OFFSET (p_page - 1) * p_limit
    LIMIT p_limit;
END;
$$;


--
-- TOC entry 282 (class 1255 OID 18922)
-- Name: fn_post_invoice(character varying, uuid, uuid, date, date, date, date, numeric, numeric, numeric, numeric, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_post_invoice(p_invoice_number character varying, p_contract_id uuid, p_customer_id uuid, p_period_start date, p_period_end date, p_issue_date date, p_due_date date, p_subtotal numeric, p_vat_rate numeric, p_vat_amount numeric, p_total_amount numeric, p_lines jsonb) RETURNS uuid
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_invoice_id UUID;
BEGIN
    INSERT INTO invoices (
        invoice_number, contract_id, customer_id, period_start, period_end,
        issue_date, due_date, subtotal, vat_rate, vat_amount, total_amount, status
    )
    VALUES (
        p_invoice_number, p_contract_id, p_customer_id, p_period_start, p_period_end,
        p_issue_date, p_due_date, p_subtotal, p_vat_rate, p_vat_amount, p_total_amount, 'Draft'
    ) RETURNING invoice_id INTO v_invoice_id;

    INSERT INTO invoice_lines (
        invoice_id, ledger_id, iso_code, charge_type, description, quantity, unit_price, total_price
    )
    SELECT 
        v_invoice_id,
        NULLIF(rec.ledger_id, '')::UUID,
        rec.iso_code,
        rec.charge_type,
        rec.description,
        rec.quantity,
        rec.unit_price,
        rec.total_price
    FROM jsonb_to_recordset(p_lines) AS rec(
        ledger_id TEXT, iso_code VARCHAR(11), charge_type VARCHAR(50), 
        description VARCHAR(255), quantity DECIMAL, unit_price DECIMAL, total_price DECIMAL
    );

    RETURN v_invoice_id;
END;
$$;


--
-- TOC entry 259 (class 1255 OID 18874)
-- Name: sp_delete_block(integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_delete_block(IN p_block_id integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE blocks SET status = 'Inactive' WHERE block_id = p_block_id;
END;
$$;


--
-- TOC entry 287 (class 1255 OID 18885)
-- Name: sp_delete_cargo_type(smallint); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_delete_cargo_type(IN p_type_id smallint)
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Kiểm tra 3 điều kiện: 
    -- 1. Có trong bảng blocks?
    -- 2. Có trong bảng inventory_ledger?
    -- 3. Tạo đã quá 1 ngày? (create_at <= thời điểm hiện tại trừ đi 1 ngày)
    IF EXISTS (SELECT 1 FROM blocks WHERE type_id = p_type_id) 
       OR EXISTS (SELECT 1 FROM inventory_ledger WHERE type_id = p_type_id)
       OR EXISTS (
           SELECT 1 
           FROM cargo_types 
           WHERE type_id = p_type_id 
             AND create_at <= (CURRENT_TIMESTAMP - INTERVAL '1 day')
       ) 
    THEN
        -- Nếu dính 1 trong 3 điều kiện trên -> Chuyển thành Inactive
        UPDATE cargo_types 
        SET status = 'Inactive' 
        WHERE type_id = p_type_id;
    ELSE
        -- Nếu sạch sẽ không có tham chiếu VÀ mới tạo trong vòng 24h -> Xóa hẳn
        DELETE FROM cargo_types 
        WHERE type_id = p_type_id;
    END IF;
END;
$$;


--
-- TOC entry 289 (class 1255 OID 18979)
-- Name: sp_delete_container(character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_delete_container(IN p_iso_code character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM inventory_ledger WHERE iso_code = p_iso_code) THEN
        RAISE EXCEPTION 'Cannot delete container because it exists in inventory ledger';
    END IF;

    IF EXISTS (SELECT 1 FROM job_orders WHERE iso_code = p_iso_code) THEN
        RAISE EXCEPTION 'Cannot delete container because it is associated with job orders';
    END IF;

    UPDATE containers SET status = 'Inactive' WHERE iso_code = p_iso_code;
END;
$$;


--
-- TOC entry 270 (class 1255 OID 18906)
-- Name: sp_delete_contract(uuid); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_delete_contract(IN p_contract_id uuid)
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE contracts SET status = 'Inactive' WHERE contract_id = p_contract_id;
END;
$$;


--
-- TOC entry 242 (class 1255 OID 18895)
-- Name: sp_delete_customer(uuid); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_delete_customer(IN p_customer_id uuid)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM contracts WHERE customer_id = p_customer_id) THEN
        RAISE EXCEPTION 'Cannot delete customer because they have existing contracts';
    END IF;

    IF EXISTS (SELECT 1 FROM invoices WHERE customer_id = p_customer_id) THEN
        RAISE EXCEPTION 'Cannot delete customer because they have existing invoices';
    END IF;

    UPDATE customers SET status = 'Inactive' WHERE customer_id = p_customer_id;
END;
$$;


--
-- TOC entry 277 (class 1255 OID 18917)
-- Name: sp_delete_job_order(uuid); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_delete_job_order(IN p_job_id uuid)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM job_orders WHERE job_id = p_job_id) THEN
        RAISE EXCEPTION 'Job order not found';
    END IF;

    UPDATE job_orders SET status = 'Cancelled' WHERE job_id = p_job_id;
END;
$$;


--
-- TOC entry 263 (class 1255 OID 18890)
-- Name: sp_delete_vehicle(integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_delete_vehicle(IN p_vehicle_id integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM job_orders WHERE vehicle_id = p_vehicle_id) THEN
        RAISE EXCEPTION 'Cannot delete vehicle because it is used in job orders';
    END IF;

    UPDATE vehicles SET status = 'Inactive' WHERE vehicle_id = p_vehicle_id;
END;
$$;


--
-- TOC entry 257 (class 1255 OID 18867)
-- Name: sp_delete_yard(integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_delete_yard(IN p_yard_id integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM blocks WHERE yard_id = p_yard_id) THEN
        RAISE EXCEPTION 'Cannot delete yard because it contains blocks';
    END IF;

    UPDATE yards SET status = 'Inactive' WHERE yard_id = p_yard_id;
END;
$$;


--
-- TOC entry 295 (class 1255 OID 19031)
-- Name: sp_post_block(character varying, numeric, integer, integer, integer, integer, integer[], text); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_post_block(IN p_block_name character varying, IN p_weight_limit numeric, IN p_yard_id integer, IN p_max_bays integer, IN p_max_rows integer, IN p_max_tiers integer, IN p_position integer[], IN p_block_exceptions text)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_block_id int;
BEGIN
    IF EXISTS (SELECT 1 FROM blocks WHERE block_name = p_block_name AND yard_id = p_yard_id) THEN
        RAISE EXCEPTION 'Block name already exists in this yard';
    END IF;

    INSERT INTO blocks (block_name, weight_limit, yard_id, max_bays ,max_rows, max_tiers, position, status)
    VALUES (p_block_name, p_weight_limit, p_yard_id,p_max_bays ,p_max_rows ,p_max_tiers, p_position, 'Active')
	RETURNING block_id INTO v_block_id;

	IF p_block_exceptions IS NOT NULL THEN
        INSERT INTO block_exceptions(block_id, from_bay, to_bay, from_row, to_row, from_tier, to_tier, type)
        SELECT v_block_id,
               (exc->>'FromBay')::int,
               (exc->>'ToBay')::int,
               (exc->>'FromRow')::int,
               (exc->>'ToRow')::int,
               (exc->>'FromTier')::int,
               (exc->>'ToTier')::int,
               exc->>'Type'
        FROM jsonb_array_elements(p_block_exceptions::jsonb) AS exc;
    END IF;
END;
$$;


--
-- TOC entry 269 (class 1255 OID 18883)
-- Name: sp_post_cargo_type(character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_post_cargo_type(IN p_type character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM cargo_types WHERE type = p_type) THEN
        RAISE EXCEPTION 'Cargo type already exists' using errcode='unique_violation';
    END IF;

    INSERT INTO cargo_types (type, status)
    VALUES (p_type, 'Active');
END;
$$;


--
-- TOC entry 291 (class 1255 OID 18998)
-- Name: sp_post_container(character varying, character varying, numeric, numeric, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_post_container(IN p_iso_code character varying, IN p_size_type character varying, IN p_tare_weight numeric, IN p_max_payload numeric, IN p_state character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM containers WHERE iso_code = p_iso_code) THEN
        RAISE EXCEPTION 'Container ISO code already exists';
    END IF;

    INSERT INTO containers (iso_code, size_type, tare_weight, max_payload, state, status)
    VALUES (p_iso_code, p_size_type, p_tare_weight, p_max_payload, p_state, 'Active');
END;
$$;


--
-- TOC entry 271 (class 1255 OID 18909)
-- Name: sp_post_contract(uuid, character varying, date, date, numeric, numeric, numeric, integer, integer, numeric, integer, numeric, numeric, numeric); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_post_contract(IN p_customer_id uuid, IN p_contract_number character varying, IN p_start_date date, IN p_end_date date, IN p_lolo_20ft_fee numeric, IN p_lolo_40ft_fee numeric, IN p_lolo_45ft_fee numeric, IN p_free_days integer, IN p_tier1_max_day integer, IN p_tier1_fee numeric, IN p_tier2_max_day integer, IN p_tier2_fee numeric, IN p_tier3_fee numeric, IN p_reefer_power_fee numeric)
    LANGUAGE plpgsql
    AS $$
BEGIN
    INSERT INTO contracts (
        customer_id, contract_number, start_date, end_date, lolo_20ft_fee, lolo_40ft_fee, lolo_45ft_fee, 
        free_days, tier1_max_day, tier1_fee, tier2_max_day, tier2_fee, tier3_fee, reefer_power_fee, status
    )
    VALUES (
        p_customer_id, p_contract_number, p_start_date, p_end_date, p_lolo_20ft_fee, lolo_40ft_fee, lolo_45ft_fee, 
        p_free_days, p_tier1_max_day, p_tier1_fee, p_tier2_max_day, p_tier2_fee, p_tier3_fee, p_reefer_power_fee, 'Active'
    );
END;
$$;


--
-- TOC entry 266 (class 1255 OID 18893)
-- Name: sp_post_customer(character varying, character varying, character varying, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_post_customer(IN p_email character varying, IN p_phone character varying, IN p_company_name character varying, IN p_tax_code character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF p_tax_code IS NOT NULL AND EXISTS (SELECT 1 FROM customers WHERE tax_code = p_tax_code) THEN
        RAISE EXCEPTION 'Tax code already exists';
    END IF;

    INSERT INTO customers (email, phone, company_name, tax_code, status)
    VALUES (p_email, p_phone, p_company_name, p_tax_code, 'Active');
END;
$$;


--
-- TOC entry 275 (class 1255 OID 18915)
-- Name: sp_post_job_order(character varying, uuid, integer, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_post_job_order(IN p_iso_code character varying, IN p_driver_id uuid, IN p_vehicle_id integer, IN p_job_type character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM containers WHERE iso_code = p_iso_code) THEN
        RAISE EXCEPTION 'Container not found';
    END IF;

    IF p_driver_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users WHERE user_id = p_driver_id) THEN
        RAISE EXCEPTION 'Driver not found';
    END IF;

    IF p_vehicle_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM vehicles WHERE vehicle_id = p_vehicle_id) THEN
        RAISE EXCEPTION 'Vehicle not found';
    END IF;

    INSERT INTO job_orders (iso_code, driver_id, vehicle_id, job_type, status)
    VALUES (p_iso_code, p_driver_id, p_vehicle_id, p_job_type, 'Pending');
END;
$$;


--
-- TOC entry 286 (class 1255 OID 18926)
-- Name: sp_post_user(character varying, character varying, character varying, character varying, smallint, character varying, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_post_user(IN p_username character varying, IN p_password_hash character varying, IN p_full_name character varying, IN p_email character varying, IN p_role_id smallint, IN p_phone character varying, IN p_license_class character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    INSERT INTO users (
        username, password_hash, full_name, email, 
        role_id, phone, license_class, status, create_at
    )
    VALUES (
        p_username, p_password_hash, p_full_name, p_email, 
        p_role_id, p_phone, p_license_class, 'Active', NOW()
    );
END;
$$;


--
-- TOC entry 261 (class 1255 OID 18888)
-- Name: sp_post_vehicle(character varying, character varying, boolean); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_post_vehicle(IN p_license_plate character varying, IN p_vehicle_type character varying, IN p_is_internal boolean)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM vehicles WHERE license_plate = p_license_plate) THEN
        RAISE EXCEPTION 'License plate already exists';
    END IF;

    INSERT INTO vehicles (license_plate, vehicle_type, is_internal, status)
    VALUES (p_license_plate, p_vehicle_type, p_is_internal, 'Active');
END;
$$;


--
-- TOC entry 243 (class 1255 OID 19003)
-- Name: sp_post_yard(character varying, character varying, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_post_yard(IN p_yard_name character varying, IN p_relative_2d_map_url character varying, IN p_address character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM yards WHERE yard_name = p_yard_name) THEN
        RAISE EXCEPTION 'Yard name already exists';
    END IF;

    INSERT INTO yards (yard_name, address,relative_2d_map_url,  status)
    VALUES (p_yard_name, p_address, p_relative_2d_map_url, 'Active');
END;
$$;


--
-- TOC entry 296 (class 1255 OID 19032)
-- Name: sp_put_block(integer, character varying, numeric, integer, integer, integer, integer, integer[], character varying, text); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_put_block(IN p_block_id integer, IN p_block_name character varying, IN p_weight_limit numeric, IN p_yard_id integer, IN p_max_bays integer, IN p_max_rows integer, IN p_max_tiers integer, IN p_position integer[], IN p_status character varying, IN p_block_exceptions text)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_yard_id INT;
BEGIN
    SELECT yard_id INTO v_yard_id FROM blocks WHERE block_id = p_block_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Block not found';
    END IF;

    IF EXISTS (
        SELECT 1 FROM blocks 
        WHERE block_name = p_block_name 
          AND yard_id = v_yard_id 
          AND block_id != p_block_id
    ) THEN
        RAISE EXCEPTION 'Block name already exists in this yard';
    END IF;

    -- cập nhật block
    UPDATE blocks 
    SET block_name   = COALESCE(p_block_name, block_name),
        weight_limit = COALESCE(p_weight_limit, weight_limit),
        yard_id      = COALESCE(p_yard_id, yard_id),
        max_bays     = COALESCE(p_max_bays, max_bays),
        max_rows     = COALESCE(p_max_rows, max_rows),
        max_tiers    = COALESCE(p_max_tiers, max_tiers),
        position     = COALESCE(p_position, position),
        status       = COALESCE(p_status, status)
    WHERE block_id = p_block_id;

    -- xử lý exceptions
    IF p_block_exceptions IS NOT NULL THEN
        -- insert những bản ghi có trong tham số nhưng chưa có trong bảng
        INSERT INTO block_exceptions(block_id, from_bay, to_bay, from_row, to_row, from_tier, to_tier, type)
        SELECT p_block_id,
               (exc->>'FromBay')::int,
               (exc->>'ToBay')::int,
               (exc->>'FromRow')::int,
               (exc->>'ToRow')::int,
               (exc->>'FromTier')::int,
               (exc->>'ToTier')::int,
               exc->>'Type'
        FROM jsonb_array_elements(p_block_exceptions::jsonb) AS exc
        WHERE NOT EXISTS (
            SELECT 1 FROM block_exceptions be
            WHERE be.block_id = p_block_id
              AND be.from_bay = (exc->>'FromBay')::int
              AND be.to_bay   = (exc->>'ToBay')::int
              AND be.from_row = (exc->>'FromRow')::int
              AND be.to_row   = (exc->>'ToRow')::int
              AND be.from_tier= (exc->>'FromTier')::int
              AND be.to_tier  = (exc->>'ToTier')::int
              AND be.type     = exc->>'Type'
        );

        -- delete những bản ghi có trong bảng nhưng không có trong tham số
        DELETE FROM block_exceptions be
        WHERE be.block_id = p_block_id
          AND NOT EXISTS (
              SELECT 1
              FROM jsonb_array_elements(p_block_exceptions::jsonb) AS exc
              WHERE be.from_bay = (exc->>'FromBay')::int
                AND be.to_bay   = (exc->>'ToBay')::int
                AND be.from_row = (exc->>'FromRow')::int
                AND be.to_row   = (exc->>'ToRow')::int
                AND be.from_tier= (exc->>'FromTier')::int
                AND be.to_tier  = (exc->>'ToTier')::int
                AND be.type     = exc->>'Type'
          );
    ELSE
        -- nếu tham số null thì xóa hết exceptions của block
        DELETE FROM block_exceptions WHERE block_id = p_block_id;
    END IF;
END;
$$;


--
-- TOC entry 238 (class 1255 OID 18999)
-- Name: sp_put_container(character varying, character varying, numeric, numeric, character varying, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_put_container(IN p_iso_code character varying, IN p_size_type character varying, IN p_tare_weight numeric, IN p_max_payload numeric, IN p_state character varying, IN p_status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM containers WHERE iso_code = p_iso_code) THEN
        RAISE EXCEPTION 'Container not found';
    END IF;

    UPDATE containers 
    SET size_type = COALESCE(p_size_type, size_type),
        tare_weight = COALESCE(p_tare_weight, tare_weight),
        max_payload = COALESCE(p_max_payload, max_payload),
        state = COALESCE(p_state, state),
        status = COALESCE(p_status, status)
    WHERE iso_code = p_iso_code;
END;
$$;


--
-- TOC entry 272 (class 1255 OID 18910)
-- Name: sp_put_contract(uuid, character varying, date, date, numeric, numeric, numeric, integer, integer, numeric, integer, numeric, numeric, numeric, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_put_contract(IN p_contract_id uuid, IN p_contract_number character varying, IN p_start_date date, IN p_end_date date, IN p_lolo_20ft_fee numeric, IN p_lolo_40ft_fee numeric, IN p_lolo_45ft_fee numeric, IN p_free_days integer, IN p_tier1_max_day integer, IN p_tier1_fee numeric, IN p_tier2_max_day integer, IN p_tier2_fee numeric, IN p_tier3_fee numeric, IN p_reefer_power_fee numeric, IN p_status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE contracts 
    SET contract_number = COALESCE(p_contract_number, contract_number),
        start_date = COALESCE(p_start_date, start_date),
        end_date = COALESCE(p_end_date, end_date),
        lolo_20ft_fee = COALESCE(p_lolo_20ft_fee, lolo_20ft_fee),
        p_lolo_40ft_fee = COALESCE(p_lolo_40ft_fee, lolo_40ft_fee),
        p_lolo_45ft_fee = COALESCE(p_lolo_45ft_fee, lolo_45ft_fee),
        free_days = COALESCE(p_free_days, free_days),
        tier1_max_day = COALESCE(p_tier1_max_day, tier1_max_day),
        tier1_fee = COALESCE(p_tier1_fee, tier1_fee),
        tier2_max_day = COALESCE(p_tier2_max_day, tier2_max_day),
        tier2_fee = COALESCE(p_tier2_fee, tier2_fee),
        tier3_fee = COALESCE(p_tier3_fee, tier3_fee),
        reefer_power_fee = COALESCE(p_reefer_power_fee, reefer_power_fee),
        status = COALESCE(p_status, status)
    WHERE contract_id = p_contract_id;
END;
$$;


--
-- TOC entry 241 (class 1255 OID 18894)
-- Name: sp_put_customer(uuid, character varying, character varying, character varying, character varying, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_put_customer(IN p_customer_id uuid, IN p_email character varying, IN p_phone character varying, IN p_company_name character varying, IN p_tax_code character varying, IN p_status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM customers WHERE customer_id = p_customer_id) THEN
        RAISE EXCEPTION 'Customer not found';
    END IF;

    IF p_tax_code IS NOT NULL AND EXISTS (SELECT 1 FROM customers WHERE tax_code = p_tax_code AND customer_id != p_customer_id) THEN
        RAISE EXCEPTION 'Tax code already exists';
    END IF;

    UPDATE customers 
    SET email = COALESCE(p_email, email),
        phone = COALESCE(p_phone, phone),
        company_name = COALESCE(p_company_name, company_name),
        tax_code = COALESCE(p_tax_code, tax_code),
        status = COALESCE(p_status, status)
    WHERE customer_id = p_customer_id;
END;
$$;


--
-- TOC entry 283 (class 1255 OID 18923)
-- Name: sp_put_invoice_status(uuid, character varying, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_put_invoice_status(IN p_invoice_id uuid, IN p_status character varying, IN p_pdf_url character varying DEFAULT NULL::character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE invoices 
    SET status = COALESCE(p_status, status),
        pdf_url = COALESCE(p_pdf_url, pdf_url)
    WHERE invoice_id = p_invoice_id;
END;
$$;


--
-- TOC entry 276 (class 1255 OID 18916)
-- Name: sp_put_job_order(uuid, character varying, uuid, integer, character varying, character varying, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_put_job_order(IN p_job_id uuid, IN p_iso_code character varying, IN p_driver_id uuid, IN p_vehicle_id integer, IN p_job_type character varying, IN p_status character varying, IN p_e_pod_url character varying)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_completed_at TIMESTAMPTZ := NULL;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM job_orders WHERE job_id = p_job_id) THEN
        RAISE EXCEPTION 'Job order not found';
    END IF;

    IF p_iso_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM containers WHERE iso_code = p_iso_code) THEN
        RAISE EXCEPTION 'Container not found';
    END IF;

    IF p_driver_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users WHERE user_id = p_driver_id) THEN
        RAISE EXCEPTION 'Driver not found';
    END IF;

    IF p_vehicle_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM vehicles WHERE vehicle_id = p_vehicle_id) THEN
        RAISE EXCEPTION 'Vehicle not found';
    END IF;

    IF p_status = 'Completed' THEN
        v_completed_at := NOW();
    END IF;

    UPDATE job_orders 
    SET iso_code = COALESCE(p_iso_code, iso_code),
        driver_id = COALESCE(p_driver_id, driver_id),
        vehicle_id = COALESCE(p_vehicle_id, vehicle_id),
        job_type = COALESCE(p_job_type, job_type),
        status = COALESCE(p_status, status),
        e_pod_url = COALESCE(p_e_pod_url, e_pod_url),
        completed_at = COALESCE(v_completed_at, completed_at)
    WHERE job_id = p_job_id;
END;
$$;


--
-- TOC entry 292 (class 1255 OID 43583)
-- Name: sp_put_user(uuid, character varying, character varying, character varying, character varying, character varying, smallint, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_put_user(IN p_user_id uuid, IN p_full_name character varying, IN p_email character varying, IN p_phone character varying, IN p_license_class character varying, IN p_password_hash character varying, IN p_role_id smallint, IN p_status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE users 
    SET full_name = COALESCE(p_full_name, full_name),
        email = COALESCE(p_email, email),
        phone = COALESCE(p_phone, phone),
        license_class = COALESCE(p_license_class, license_class),
        password_hash = COALESCE(p_password_hash, password_hash),
		role_id = coalesce(p_role_id, role_id),
        status = COALESCE(p_status, status)
    WHERE user_id = p_user_id;
END;
$$;


--
-- TOC entry 262 (class 1255 OID 18889)
-- Name: sp_put_vehicle(integer, character varying, character varying, boolean, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_put_vehicle(IN p_vehicle_id integer, IN p_license_plate character varying, IN p_vehicle_type character varying, IN p_is_internal boolean, IN p_status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM vehicles WHERE vehicle_id = p_vehicle_id) THEN
        RAISE EXCEPTION 'Vehicle not found';
    END IF;

    IF EXISTS (SELECT 1 FROM vehicles WHERE license_plate = p_license_plate AND vehicle_id != p_vehicle_id) THEN
        RAISE EXCEPTION 'License plate already exists';
    END IF;

    UPDATE vehicles 
    SET license_plate = COALESCE(p_license_plate, license_plate),
        vehicle_type = COALESCE(p_vehicle_type, vehicle_type),
        is_internal = COALESCE(p_is_internal, is_internal),
        status = COALESCE(p_status, status)
    WHERE vehicle_id = p_vehicle_id;
END;
$$;


--
-- TOC entry 244 (class 1255 OID 19006)
-- Name: sp_put_yard(integer, character varying, character varying, character varying, character varying); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_put_yard(IN p_yard_id integer, IN p_yard_name character varying, IN p_address character varying, IN p_relative_2d_map_url character varying, IN p_status character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM yards WHERE yard_id = p_yard_id) THEN
        RAISE EXCEPTION 'Yard not found';
    END IF;

    IF EXISTS (SELECT 1 FROM yards WHERE yard_name = p_yard_name AND yard_id != p_yard_id) THEN
        RAISE EXCEPTION 'Yard name already exists';
    END IF;

    UPDATE yards 
    SET yard_name = COALESCE(p_yard_name, yard_name),
        address = COALESCE(p_address, address),
		relative_2d_map_url = COALESCE(p_relative_2d_map_url, relative_2d_map_url),
        status = COALESCE(p_status, status)
    WHERE yard_id = p_yard_id;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 237 (class 1259 OID 19010)
-- Name: block_exceptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.block_exceptions (
    block_id integer NOT NULL,
    from_bay integer,
    to_bay integer,
    from_row integer,
    to_row integer,
    from_tier integer,
    to_tier integer,
    type character varying(50)
);


--
-- TOC entry 233 (class 1259 OID 18765)
-- Name: blocks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.blocks (
    block_id integer NOT NULL,
    block_name character varying(10) NOT NULL,
    weight_limit numeric(10,2) NOT NULL,
    yard_id integer NOT NULL,
    status character varying(20) DEFAULT 'Active'::character varying,
    max_rows integer,
    max_bays integer,
    max_tiers integer,
    "position" integer[]
);


--
-- TOC entry 232 (class 1259 OID 18764)
-- Name: blocks_block_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.blocks_block_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5198 (class 0 OID 0)
-- Dependencies: 232
-- Name: blocks_block_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.blocks_block_id_seq OWNED BY public.blocks.block_id;


--
-- TOC entry 231 (class 1259 OID 18756)
-- Name: cargo_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cargo_types (
    type_id smallint NOT NULL,
    type character varying(255),
    status character varying(20) DEFAULT 'Active'::character varying,
    create_at timestamp with time zone DEFAULT now()
);


--
-- TOC entry 230 (class 1259 OID 18755)
-- Name: cargo_types_type_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cargo_types_type_id_seq
    AS smallint
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5199 (class 0 OID 0)
-- Dependencies: 230
-- Name: cargo_types_type_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cargo_types_type_id_seq OWNED BY public.cargo_types.type_id;


--
-- TOC entry 234 (class 1259 OID 18787)
-- Name: containers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.containers (
    iso_code character varying(11) NOT NULL,
    size_type character varying(10) NOT NULL,
    max_payload numeric(10,2) NOT NULL,
    state character varying(20),
    status character varying(20) DEFAULT 'Active'::character varying,
    tare_weight numeric(10,2) NOT NULL
);


--
-- TOC entry 223 (class 1259 OID 18643)
-- Name: contracts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contracts (
    contract_id uuid DEFAULT gen_random_uuid() NOT NULL,
    customer_id uuid NOT NULL,
    contract_number character varying(50) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    lolo_20ft_fee numeric(15,2) NOT NULL,
    lolo_40ft_45ft_fee numeric(15,2) NOT NULL,
    free_days integer DEFAULT 7 NOT NULL,
    tier1_max_day integer DEFAULT 14 NOT NULL,
    tier1_fee numeric(15,2) NOT NULL,
    tier2_max_day integer DEFAULT 30 NOT NULL,
    tier2_fee numeric(15,2) NOT NULL,
    tier3_fee numeric(15,2) NOT NULL,
    reefer_power_fee numeric(15,2) NOT NULL,
    status character varying(20) DEFAULT 'Active'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- TOC entry 222 (class 1259 OID 18630)
-- Name: customers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customers (
    customer_id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(255),
    phone character varying(20),
    company_name character varying(255) NOT NULL,
    tax_code character varying(50),
    status character varying(20) DEFAULT 'Active'::character varying
);


--
-- TOC entry 235 (class 1259 OID 18798)
-- Name: inventory_ledger; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inventory_ledger (
    ledger_id uuid DEFAULT gen_random_uuid() NOT NULL,
    block_id integer NOT NULL,
    type_id smallint,
    gate_in_time timestamp with time zone NOT NULL,
    gate_out_time timestamp with time zone,
    status character varying(20) NOT NULL,
    blocked_bay integer,
    occupied_pos jsonb,
    contract_id uuid NOT NULL,
    cargo_weight numeric(10,2) NOT NULL,
    iso_code character varying(11) NOT NULL
);


--
-- TOC entry 225 (class 1259 OID 18710)
-- Name: invoice_lines; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoice_lines (
    line_id uuid DEFAULT gen_random_uuid() NOT NULL,
    invoice_id uuid NOT NULL,
    ledger_id uuid,
    iso_code character varying(11) NOT NULL,
    charge_type character varying(50) NOT NULL,
    description character varying(255),
    quantity numeric(10,2) NOT NULL,
    unit_price numeric(15,2) NOT NULL,
    total_price numeric(15,2) NOT NULL
);


--
-- TOC entry 224 (class 1259 OID 18675)
-- Name: invoices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoices (
    invoice_id uuid DEFAULT gen_random_uuid() NOT NULL,
    invoice_number character varying(50) NOT NULL,
    contract_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    period_start date NOT NULL,
    period_end date NOT NULL,
    issue_date date DEFAULT CURRENT_DATE NOT NULL,
    due_date date NOT NULL,
    subtotal numeric(15,2) NOT NULL,
    vat_rate numeric(5,2) DEFAULT 8.00,
    vat_amount numeric(15,2) NOT NULL,
    total_amount numeric(15,2) NOT NULL,
    status character varying(20) DEFAULT 'Draft'::character varying,
    pdf_url character varying(500),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- TOC entry 236 (class 1259 OID 18832)
-- Name: job_orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.job_orders (
    job_id uuid DEFAULT gen_random_uuid() NOT NULL,
    driver_id uuid,
    vehicle_id integer,
    job_type character varying(20) NOT NULL,
    status character varying(30) DEFAULT 'Pending'::character varying,
    e_pod_url character varying(500),
    completed_at timestamp with time zone,
    iso_code character varying(11) NOT NULL
);


--
-- TOC entry 220 (class 1259 OID 18597)
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.roles (
    role_id smallint NOT NULL,
    role_name character varying(50) NOT NULL
);


--
-- TOC entry 219 (class 1259 OID 18596)
-- Name: roles_role_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.roles_role_id_seq
    AS smallint
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5200 (class 0 OID 0)
-- Dependencies: 219
-- Name: roles_role_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.roles_role_id_seq OWNED BY public.roles.role_id;


--
-- TOC entry 221 (class 1259 OID 18607)
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    user_id uuid DEFAULT gen_random_uuid() NOT NULL,
    username character varying(50) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role_id smallint NOT NULL,
    full_name character varying(100) NOT NULL,
    phone character varying(20),
    license_class character varying(10),
    email character varying(255) NOT NULL,
    create_at timestamp with time zone DEFAULT now(),
    status character varying(20) DEFAULT 'Active'::character varying
);


--
-- TOC entry 227 (class 1259 OID 18729)
-- Name: vehicles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vehicles (
    vehicle_id integer NOT NULL,
    license_plate character varying(20) NOT NULL,
    vehicle_type character varying(50) NOT NULL,
    is_internal boolean DEFAULT true,
    status character varying(20) DEFAULT 'Active'::character varying
);


--
-- TOC entry 226 (class 1259 OID 18728)
-- Name: vehicles_vehicle_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.vehicles_vehicle_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5201 (class 0 OID 0)
-- Dependencies: 226
-- Name: vehicles_vehicle_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.vehicles_vehicle_id_seq OWNED BY public.vehicles.vehicle_id;


--
-- TOC entry 229 (class 1259 OID 18743)
-- Name: yards; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.yards (
    yard_id integer NOT NULL,
    yard_name character varying(255) NOT NULL,
    address character varying(255) NOT NULL,
    status character varying(20) DEFAULT 'Active'::character varying,
    relative_2d_map_url character varying
);


--
-- TOC entry 228 (class 1259 OID 18742)
-- Name: yards_yard_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.yards_yard_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5202 (class 0 OID 0)
-- Dependencies: 228
-- Name: yards_yard_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.yards_yard_id_seq OWNED BY public.yards.yard_id;


--
-- TOC entry 4988 (class 2604 OID 18972)
-- Name: blocks block_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blocks ALTER COLUMN block_id SET DEFAULT nextval('public.blocks_block_id_seq'::regclass);


--
-- TOC entry 4985 (class 2604 OID 18973)
-- Name: cargo_types type_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargo_types ALTER COLUMN type_id SET DEFAULT nextval('public.cargo_types_type_id_seq'::regclass);


--
-- TOC entry 4962 (class 2604 OID 18974)
-- Name: roles role_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles ALTER COLUMN role_id SET DEFAULT nextval('public.roles_role_id_seq'::regclass);


--
-- TOC entry 4980 (class 2604 OID 18975)
-- Name: vehicles vehicle_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vehicles ALTER COLUMN vehicle_id SET DEFAULT nextval('public.vehicles_vehicle_id_seq'::regclass);


--
-- TOC entry 4983 (class 2604 OID 18976)
-- Name: yards yard_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yards ALTER COLUMN yard_id SET DEFAULT nextval('public.yards_yard_id_seq'::regclass);


--
-- TOC entry 5025 (class 2606 OID 18776)
-- Name: blocks blocks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blocks
    ADD CONSTRAINT blocks_pkey PRIMARY KEY (block_id);


--
-- TOC entry 5023 (class 2606 OID 18763)
-- Name: cargo_types cargo_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargo_types
    ADD CONSTRAINT cargo_types_pkey PRIMARY KEY (type_id);


--
-- TOC entry 5027 (class 2606 OID 18985)
-- Name: containers containers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.containers
    ADD CONSTRAINT containers_pkey PRIMARY KEY (iso_code);


--
-- TOC entry 5007 (class 2606 OID 18669)
-- Name: contracts contracts_contract_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contracts
    ADD CONSTRAINT contracts_contract_number_key UNIQUE (contract_number);


--
-- TOC entry 5009 (class 2606 OID 18667)
-- Name: contracts contracts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contracts
    ADD CONSTRAINT contracts_pkey PRIMARY KEY (contract_id);


--
-- TOC entry 5003 (class 2606 OID 18640)
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (customer_id);


--
-- TOC entry 5005 (class 2606 OID 18642)
-- Name: customers customers_tax_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_tax_code_key UNIQUE (tax_code);


--
-- TOC entry 5029 (class 2606 OID 18811)
-- Name: inventory_ledger inventory_ledger_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_ledger
    ADD CONSTRAINT inventory_ledger_pkey PRIMARY KEY (ledger_id);


--
-- TOC entry 5015 (class 2606 OID 18722)
-- Name: invoice_lines invoice_lines_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_lines
    ADD CONSTRAINT invoice_lines_pkey PRIMARY KEY (line_id);


--
-- TOC entry 5011 (class 2606 OID 18699)
-- Name: invoices invoices_invoice_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_invoice_number_key UNIQUE (invoice_number);


--
-- TOC entry 5013 (class 2606 OID 18697)
-- Name: invoices invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (invoice_id);


--
-- TOC entry 5031 (class 2606 OID 18843)
-- Name: job_orders job_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_orders
    ADD CONSTRAINT job_orders_pkey PRIMARY KEY (job_id);


--
-- TOC entry 4995 (class 2606 OID 18604)
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (role_id);


--
-- TOC entry 4997 (class 2606 OID 18606)
-- Name: roles roles_role_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_role_name_key UNIQUE (role_name);


--
-- TOC entry 4999 (class 2606 OID 18622)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- TOC entry 5001 (class 2606 OID 18624)
-- Name: users users_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_key UNIQUE (username);


--
-- TOC entry 5017 (class 2606 OID 18741)
-- Name: vehicles vehicles_license_plate_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vehicles
    ADD CONSTRAINT vehicles_license_plate_key UNIQUE (license_plate);


--
-- TOC entry 5019 (class 2606 OID 18739)
-- Name: vehicles vehicles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vehicles
    ADD CONSTRAINT vehicles_pkey PRIMARY KEY (vehicle_id);


--
-- TOC entry 5021 (class 2606 OID 18754)
-- Name: yards yards_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yards
    ADD CONSTRAINT yards_pkey PRIMARY KEY (yard_id);


--
-- TOC entry 5045 (class 2606 OID 19013)
-- Name: block_exceptions block_exceptions_block_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.block_exceptions
    ADD CONSTRAINT block_exceptions_block_id_fkey FOREIGN KEY (block_id) REFERENCES public.blocks(block_id);


--
-- TOC entry 5037 (class 2606 OID 18777)
-- Name: blocks blocks_yard_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blocks
    ADD CONSTRAINT blocks_yard_id_fkey FOREIGN KEY (yard_id) REFERENCES public.yards(yard_id);


--
-- TOC entry 5033 (class 2606 OID 18670)
-- Name: contracts contracts_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contracts
    ADD CONSTRAINT contracts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(customer_id);


--
-- TOC entry 5038 (class 2606 OID 18817)
-- Name: inventory_ledger inventory_ledger_block_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_ledger
    ADD CONSTRAINT inventory_ledger_block_id_fkey FOREIGN KEY (block_id) REFERENCES public.blocks(block_id);


--
-- TOC entry 5039 (class 2606 OID 18827)
-- Name: inventory_ledger inventory_ledger_contract_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_ledger
    ADD CONSTRAINT inventory_ledger_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES public.contracts(contract_id);


--
-- TOC entry 5040 (class 2606 OID 18991)
-- Name: inventory_ledger inventory_ledger_iso_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_ledger
    ADD CONSTRAINT inventory_ledger_iso_code_fkey FOREIGN KEY (iso_code) REFERENCES public.containers(iso_code);


--
-- TOC entry 5041 (class 2606 OID 18822)
-- Name: inventory_ledger inventory_ledger_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_ledger
    ADD CONSTRAINT inventory_ledger_type_id_fkey FOREIGN KEY (type_id) REFERENCES public.cargo_types(type_id);


--
-- TOC entry 5036 (class 2606 OID 18723)
-- Name: invoice_lines invoice_lines_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_lines
    ADD CONSTRAINT invoice_lines_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(invoice_id);


--
-- TOC entry 5034 (class 2606 OID 18700)
-- Name: invoices invoices_contract_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES public.contracts(contract_id);


--
-- TOC entry 5035 (class 2606 OID 18705)
-- Name: invoices invoices_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(customer_id);


--
-- TOC entry 5042 (class 2606 OID 18849)
-- Name: job_orders job_orders_driver_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_orders
    ADD CONSTRAINT job_orders_driver_id_fkey FOREIGN KEY (driver_id) REFERENCES public.users(user_id);


--
-- TOC entry 5043 (class 2606 OID 18986)
-- Name: job_orders job_orders_iso_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_orders
    ADD CONSTRAINT job_orders_iso_code_fkey FOREIGN KEY (iso_code) REFERENCES public.containers(iso_code);


--
-- TOC entry 5044 (class 2606 OID 18854)
-- Name: job_orders job_orders_vehicle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_orders
    ADD CONSTRAINT job_orders_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(vehicle_id);


--
-- TOC entry 5032 (class 2606 OID 18625)
-- Name: users users_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(role_id);


-- Completed on 2026-04-14 05:30:36

--
-- PostgreSQL database dump complete
--

\unrestrict 4x4ldAOCesg1B9oYrssSCFHg2td1plHSWEcISzg8YyvwHk22mNgdTFBBIxcPXWz

