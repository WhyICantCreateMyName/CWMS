const { Client } = require('pg');
const DB_CONN = 'postgresql://postgres:123456@localhost:5432/CWMS';

async function run() {
    const client = new Client({ connectionString: DB_CONN });
    try {
        await client.connect();
        
        // 1. Tìm tất cả các bản ghi chưa có seal_no (hoặc seal_no rỗng)
        const selectRes = await client.query(`
            SELECT job_id, iso_code 
            FROM job_orders 
            WHERE seal_no IS NULL OR seal_no = '';
        `);
        
        const jobs = selectRes.rows;
        console.log(`Tìm thấy ${jobs.length} bản ghi chưa có mã kẹp chì (seal_no).`);
        
        if (jobs.length === 0) {
            console.log('Không có bản ghi nào cần cập nhật.');
            return;
        }

        // 2. Cập nhật từng bản ghi
        let updatedCount = 0;
        for (const job of jobs) {
            // Sinh mã kẹp chì: HC + 7 chữ số ngẫu nhiên
            const randomDigits = Math.floor(1000000 + Math.random() * 9000000).toString();
            const sealCode = `HC${randomDigits}`;
            
            await client.query(`
                UPDATE job_orders 
                SET seal_no = $1 
                WHERE job_id = $2;
            `, [sealCode, job.job_id]);
            
            updatedCount++;
            console.log(`[Đã cập nhật] Job ID: ${job.job_id} (${job.iso_code}) -> Seal: ${sealCode}`);
        }
        
        console.log(`\nHoàn thành! Đã cập nhật thành công ${updatedCount}/${jobs.length} bản ghi.`);
    } catch (error) {
        console.error('Lỗi khi thực hiện script:', error);
    } finally {
        await client.end();
    }
}

run();
