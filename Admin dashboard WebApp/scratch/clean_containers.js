const { Client } = require('pg');

const DB_CONN = 'postgresql://postgres:123456@localhost:5432/CWMS';

async function run() {
    console.log('================================================================');
    console.log('       DỌN DẸP CONTAINER CHƯA ĐƯỢC CẤP VỊ TRÍ & LIÊN QUAN');
    console.log('================================================================\n');

    const client = new Client({ connectionString: DB_CONN });
    
    try {
        await client.connect();
        console.log('[DEBUG] Kết nối CSDL thành công.');

        // Tìm các container không có occupied_pos hoạt động nào trong inventory_ledger_details
        // Hoặc không có bản ghi ledger details nào cả
        const findQuery = `
            SELECT c.iso_code 
            FROM containers c
            LEFT JOIN inventory_ledger il ON c.iso_code = il.iso_code
            LEFT JOIN (
                SELECT ledger_id, occupied_pos 
                FROM inventory_ledger_details 
                WHERE occupied_pos IS NOT NULL
            ) ild ON il.ledger_id = ild.ledger_id
            GROUP BY c.iso_code
            HAVING COUNT(ild.ledger_id) = 0
        `;

        const res = await client.query(findQuery);
        const containersToDelete = res.rows.map(r => r.iso_code);

        console.log(`[INFO] Tìm thấy ${containersToDelete.length} container chưa từng được cấp vị trí bãi.`);
        
        if (containersToDelete.length === 0) {
            console.log('[INFO] Không có container nào cần dọn dẹp.');
            return;
        }

        console.log('Danh sách các container sẽ xóa:', containersToDelete);

        // Bắt đầu Transaction để đảm bảo tính toàn vẹn
        await client.query('BEGIN');
        
        for (const isoCode of containersToDelete) {
            console.log(`\n[DEBUG] Đang xóa dữ liệu liên quan đến container: ${isoCode}`);

            // 1. Xóa trong bảng job_progress liên kết với job_orders của container này
            const delProgress = await client.query(`
                DELETE FROM job_progress 
                WHERE job_id IN (SELECT job_id FROM job_orders WHERE iso_code = $1)
            `, [isoCode]);
            console.log(`   -> Đã xóa ${delProgress.rowCount} bản ghi job_progress.`);

            // 2. Xóa các chi tiết ledger details
            const delLedgerDetails = await client.query(`
                DELETE FROM inventory_ledger_details 
                WHERE ledger_id IN (SELECT ledger_id FROM inventory_ledger WHERE iso_code = $1)
            `, [isoCode]);
            console.log(`   -> Đã xóa ${delLedgerDetails.rowCount} bản ghi inventory_ledger_details.`);

            // 3. Xóa sổ kho inventory_ledger
            const delLedger = await client.query(`
                DELETE FROM inventory_ledger WHERE iso_code = $1
            `, [isoCode]);
            console.log(`   -> Đã xóa ${delLedger.rowCount} bản ghi inventory_ledger.`);

            // 4. Xóa lệnh job_orders
            const delJobs = await client.query(`
                DELETE FROM job_orders WHERE iso_code = $1
            `, [isoCode]);
            console.log(`   -> Đã xóa ${delJobs.rowCount} bản ghi job_orders.`);

            // 5. Xóa container
            const delContainer = await client.query(`
                DELETE FROM containers WHERE iso_code = $1
            `, [isoCode]);
            console.log(`   -> Đã xóa container ${isoCode}.`);
        }

        await client.query('COMMIT');
        console.log('\n================================================================');
        console.log('                 DỌN DẸP HOÀN TẤT THÀNH CÔNG');
        console.log('================================================================');

    } catch (error) {
        console.error('Lỗi khi thực hiện dọn dẹp, đang rollback...', error);
        await client.query('ROLLBACK');
    } finally {
        await client.end();
    }
}

run();
