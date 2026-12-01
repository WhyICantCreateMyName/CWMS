import psycopg2

def run_seed():
    db_uri = "postgresql://postgres:123456@localhost:5432/CWMS"
    print("Connecting to database...")
    conn = psycopg2.connect(db_uri)
    cur = conn.cursor()
    
    print("Reading SQL script...")
    with open("seed_jobs.sql", "r", encoding="utf-8") as f:
        sql = f.read()
        
    print("Executing SQL script...")
    cur.execute(sql)
    conn.commit()
    
    print("Verification:")
    cur.execute("SELECT COUNT(*) FROM users WHERE username LIKE 'tx%'")
    users_count = cur.fetchone()[0]
    print(f"Total drivers seeded: {users_count}")
    
    cur.execute("SELECT COUNT(*) FROM vehicles WHERE license_plate LIKE '15C-284.%'")
    vehicles_count = cur.fetchone()[0]
    print(f"Total vehicles seeded: {vehicles_count}")
    
    cur.execute("""
        SELECT jp.status, COUNT(*) 
        FROM job_progress jp 
        JOIN job_orders jo ON jp.job_id = jo.job_id 
        WHERE jo.driver_id IN (
            'd1111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222',
            'd3333333-3333-3333-3333-333333333333', 'd4444444-4444-4444-4444-444444444444',
            'd5555555-5555-5555-5555-555555555555', 'd6666666-6666-6666-6666-666666666666',
            'd7777777-7777-7777-7777-777777777777', 'd8888888-8888-8888-8888-888888888888',
            'd9999999-9999-9999-9999-999999999999', 'daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
        )
        GROUP BY jp.status
    """)
    jobs_summary = cur.fetchall()
    print("Jobs breakdown by status:")
    for status, count in jobs_summary:
        print(f"  - {status}: {count}")

    cur.close()
    conn.close()
    print("Seed complete and verified!")

if __name__ == "__main__":
    run_seed()
