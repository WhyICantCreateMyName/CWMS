const { Client } = require('pg');

const DB_CONN = 'postgresql://postgres:123456@localhost:5432/CWMS';

async function run() {
    const client = new Client({ connectionString: DB_CONN });
    try {
        await client.connect();
        console.log('Connected to database. Creating table container_eirs...');
        
        await client.query(`
            CREATE TABLE IF NOT EXISTS container_eirs (
                iso_code VARCHAR(50) NOT NULL,
                description TEXT,
                damage_type VARCHAR(50) NOT NULL,
                image_url TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
                FOREIGN KEY (iso_code) REFERENCES containers(iso_code) ON DELETE CASCADE
            );
        `);
        
        console.log('Table container_eirs created successfully (or already existed).');
    } catch (error) {
        console.error('Error running migration:', error);
    } finally {
        await client.end();
    }
}

run();
