-- 1. Create the new details table
CREATE TABLE IF NOT EXISTS inventory_ledger_details (
    detail_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ledger_id UUID NOT NULL REFERENCES inventory_ledger(ledger_id) ON DELETE CASCADE,
    block_id INT NOT NULL REFERENCES blocks(block_id),
    yard_id INT REFERENCES yards(yard_id),
    occupied_pos JSONB,
    blocked_around BOOLEAN DEFAULT FALSE,
    job_id UUID REFERENCES job_orders(job_id),
    start_time TIMESTAMP NOT NULL DEFAULT NOW(),
    end_time TIMESTAMP,
    status VARCHAR(20) DEFAULT 'ACTIVE'
);

-- 2. Backfill existing location data
INSERT INTO inventory_ledger_details (ledger_id, block_id, yard_id, occupied_pos, blocked_around, job_id, start_time, end_time, status)
SELECT ledger_id, block_id, yard_id, occupied_pos, blocked_around, job_id, gate_in_time, gate_out_time, 
       CASE WHEN status = 'EXPORTED' THEN 'EXPORTED' WHEN status = 'MOVED' THEN 'MOVED' ELSE 'ACTIVE' END
FROM inventory_ledger
ON CONFLICT DO NOTHING;

-- 3. Drop duplicate/obsolete columns from the main ledger table
ALTER TABLE inventory_ledger DROP COLUMN IF EXISTS block_id;
ALTER TABLE inventory_ledger DROP COLUMN IF EXISTS yard_id;
ALTER TABLE inventory_ledger DROP COLUMN IF EXISTS occupied_pos;
ALTER TABLE inventory_ledger DROP COLUMN IF EXISTS blocked_around;
