const { Client } = require('pg');
const DB_CONN = 'postgresql://postgres:123456@localhost:5432/CWMS';

async function run() {
    const client = new Client({ connectionString: DB_CONN });
    try {
        await client.connect();
        const res = await client.query(`
            DELETE FROM job_progress 
            WHERE job_id = '88e0983c-b3e4-4aa2-9a83-7464a7c74408' 
              AND status = 'GATE_CHECKED';
        `);
        console.log('Successfully reset job status back to PICKED_UP. Rows deleted:', res.rowCount);
    } catch (error) {
        console.error(error);
    } finally {
        await client.end();
    }
}
run();
