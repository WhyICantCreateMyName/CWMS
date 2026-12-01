const { Client } = require('pg');

const DB_CONN = 'postgresql://postgres:123456@localhost:5432/CWMS';

async function run() {
    const client = new Client({ connectionString: DB_CONN });
    try {
        await client.connect();
        const res = await client.query(`
            SELECT 
                j.job_id, 
                j.iso_code, 
                j.job_type, 
                j.e_pod_url,
                j.create_at,
                (SELECT status FROM job_progress WHERE job_id = j.job_id ORDER BY completed_at DESC LIMIT 1) as current_status
            FROM job_orders j
            WHERE j.driver_id = 'd3c2c5ed-5abc-4dd0-81d9-0389394e3908'
            ORDER BY j.create_at DESC;
        `);
        console.log('Jobs for driver Ngô Văn Nam:', JSON.stringify(res.rows, null, 2));
    } catch (error) {
        console.error(error);
    } finally {
        await client.end();
    }
}

run();
