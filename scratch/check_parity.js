const { Client } = require('pg');

const DB_CONN = 'postgresql://postgres:123456@localhost:5432/CWMS';

async function run() {
    console.log('================================================================');
    console.log('        KIỂM TRA VI PHẠM QUY TẮC ĐÁNH SỐ CHẴN LẺ BÃI (BAY)');
    console.log('================================================================\n');

    const client = new Client({ connectionString: DB_CONN });
    
    try {
        await client.connect();
        
        const res = await client.query(`
            SELECT 
              ild.detail_id,
              il.iso_code,
              cont.size_type,
              ild.block_id,
              b.block_name,
              (ild.occupied_pos->>'bay')::int as bay,
              (ild.occupied_pos->>'row')::int as row,
              (ild.occupied_pos->>'tier')::int as tier
            FROM inventory_ledger_details ild
            JOIN inventory_ledger il ON ild.ledger_id = il.ledger_id
            JOIN containers cont ON il.iso_code = cont.iso_code
            JOIN blocks b ON ild.block_id = b.block_id
            WHERE ild.end_time IS NULL AND ild.occupied_pos IS NOT NULL
        `);
        
        const items = res.rows;
        console.log(`[INFO] Tổng số container đang hoạt động trong bãi: ${items.length}`);
        
        const violations = [];
        
        // 1. Kiểm tra gán sai loại Bay (20ft vào Even Bay hoặc 40ft+ vào Odd Bay)
        for (const item of items) {
            const sizeChar = item.size_type ? item.size_type[0] : '2';
            const length = (sizeChar === '4' || sizeChar === 'L' || sizeChar === 'M') ? 40 : 20;
            const isOdd = item.bay % 2 === 1;
            
            if (length === 20 && !isOdd) {
                violations.push({
                    type: 'Sai quy chuẩn: Cont 20ft đặt ở Bay chẵn (Even Bay)',
                    iso_code: item.iso_code,
                    size_type: item.size_type,
                    block: item.block_name,
                    pos: `B${item.bay}-R${item.row}-T${item.tier}`
                });
            }
            if (length === 40 && isOdd) {
                violations.push({
                    type: 'Sai quy chuẩn: Cont 40ft+ đặt ở Bay lẻ (Odd Bay)',
                    iso_code: item.iso_code,
                    size_type: item.size_type,
                    block: item.block_name,
                    pos: `B${item.bay}-R${item.row}-T${item.tier}`
                });
            }
        }

        // 2. Kiểm tra va chạm vật lý (Cont 40ft ở Bay chẵn đè lên Cont khác ở Bay lẻ lân cận b-1 hoặc b+1)
        for (let i = 0; i < items.length; i++) {
            const a = items[i];
            const sizeCharA = a.size_type ? a.size_type[0] : '2';
            const is40ftA = (sizeCharA === '4' || sizeCharA === 'L' || sizeCharA === 'M');
            
            if (!is40ftA) continue; // Chỉ kiểm tra va chạm từ phía container 40ft
            
            const coveredBays = [a.bay - 1, a.bay + 1];
            
            for (let j = 0; j < items.length; j++) {
                if (i === j) continue;
                const b = items[j];
                
                if (a.block_id === b.block_id && a.row === b.row && a.tier === b.tier) {
                    if (coveredBays.includes(b.bay)) {
                        violations.push({
                            type: 'Va chạm vật lý (Overlap Collision)',
                            iso_code_40ft: a.iso_code,
                            iso_code_other: b.iso_code,
                            block: a.block_name,
                            pos_40ft: `Bay ${a.bay} (Row ${a.row}, Tier ${a.tier})`,
                            pos_other: `Bay ${b.bay} (Row ${b.row}, Tier ${b.tier})`,
                            message: `Cont 40ft ${a.iso_code} chiếm cả Bay ${a.bay-1} & ${a.bay+1}, nhưng phát hiện Cont ${b.iso_code} đang nằm ở Bay ${b.bay} cùng Row/Tier!`
                        });
                    }
                }
            }
        }
        
        console.log('\n================ Kết quả kiểm tra ================');
        if (violations.length === 0) {
            console.log('[OK] Không phát hiện bất kỳ bản ghi nào vi phạm quy tắc bay chẵn/lẻ!');
        } else {
            console.log(`[CẢNH BÁO] Phát hiện ${violations.length} trường hợp vi phạm:`);
            console.log(JSON.stringify(violations, null, 2));
        }
        console.log('==================================================');

    } catch (error) {
        console.error('Lỗi khi thực hiện kiểm tra:', error);
    } finally {
        await client.end();
    }
}

run();
