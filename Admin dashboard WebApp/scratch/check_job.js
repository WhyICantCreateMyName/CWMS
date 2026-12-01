const { Client } = require('pg');
const DB_CONN = 'postgresql://postgres:123456@localhost:5432/CWMS';

async function run() {
    const client = new Client({ connectionString: DB_CONN });
    try {
        await client.connect();
        const jobRes = await client.query("SELECT job_id, iso_code FROM job_orders WHERE iso_code = 'OOLU8949710'");
        if (jobRes.rows.length > 0) {
            const jobId = jobRes.rows[0].job_id;
            console.log('Job Order details:', jobRes.rows[0]);
            
            const progressRes = await client.query(
                "SELECT * FROM job_progress WHERE job_id = $1 ORDER BY completed_at DESC", 
                [jobId]
            );
            console.log('Job Progress History:', progressRes.rows);
        } else {
            console.log('Job not found');
        }
    } catch (e) {
        console.error(e);
    } finally {
        await client.end();
    }
}
run();
