using Npgsql;
using Dapper;
using System.Data;

namespace CWMS_API.Utils
{
    public class DbHelper : IDisposable
    {
        private readonly string _connectionString;
        private NpgsqlConnection? _connection;

        public DbHelper(string connectionString)
        {
            _connectionString = connectionString ?? throw new ArgumentNullException(nameof(connectionString));
        }

        private async Task<NpgsqlConnection> GetOpenConnectionAsync()
        {
            var conn = new NpgsqlConnection(_connectionString);
            await conn.OpenAsync();
            return conn;
        }

        // ───────────────────────────────────────────────
        // 1. Query đơn giản → trả về 1 record hoặc default
        // ───────────────────────────────────────────────
        public async Task<T?> QueryFirstOrDefaultAsync<T>(string sql, object? param = null)
        {
            await using var conn = await GetOpenConnectionAsync();
            return await conn.QueryFirstOrDefaultAsync<T>(sql, param);
        }

        // ───────────────────────────────────────────────
        // 2. Query nhiều record
        // ───────────────────────────────────────────────
        public async Task<IEnumerable<T>> QueryAsync<T>(string sql, object? param = null)
        {
            await using var conn = await GetOpenConnectionAsync();
            return await conn.QueryAsync<T>(sql, param);
        }

        // ───────────────────────────────────────────────
        // 3. Thực thi stored procedure / function trả về dữ liệu
        // Ví dụ: SELECT * FROM get_user_by_id(5)
        //       hoặc CALL update_user_stat(?, ?)
        // ───────────────────────────────────────────────
        public async Task<IEnumerable<T>> ExecuteProcedureQueryAsync<T>(
            string procedureName,
            object? parameters = null,
            CommandType commandType = CommandType.StoredProcedure)
        {
            await using var conn = await GetOpenConnectionAsync();

            // PostgreSQL thường dùng tên hàm/procedure trực tiếp
            return await conn.QueryAsync<T>(
                procedureName,
                parameters,
                commandType: commandType);
        }

        // ───────────────────────────────────────────────
        // 4. Thực thi procedure/function không trả về dataset
        // (INSERT, UPDATE, DELETE, CALL proc không RETURN QUERY)
        // ───────────────────────────────────────────────
        public async Task<int> ExecuteProcedureNonQueryAsync(
            string procedureName,
            object? parameters = null,
            CommandType commandType = CommandType.StoredProcedure)
        {
            await using var conn = await GetOpenConnectionAsync();

            return await conn.ExecuteAsync(
                procedureName,
                parameters,
                commandType: commandType);
        }

        // ───────────────────────────────────────────────
        // 5. Thực thi scalar (trả về 1 giá trị duy nhất)
        // Ví dụ: SELECT get_user_count() → int
        // ───────────────────────────────────────────────
        public async Task<T> ExecuteScalarAsync<T>(
            string sqlOrFunction,
            object? param = null,
            CommandType commandType = CommandType.Text)
        {
            await using var conn = await GetOpenConnectionAsync();
            return await conn.ExecuteScalarAsync<T>(sqlOrFunction, param, commandType: commandType);
        }

        // ───────────────────────────────────────────────
        // 6. Transaction ví dụ (nếu cần nhiều lệnh cùng lúc)
        // ───────────────────────────────────────────────
        public async Task<T> ExecuteInTransactionAsync<T>(Func<IDbConnection, IDbTransaction, Task<T>> action)
        {
            await using var conn = await GetOpenConnectionAsync();
            await using var transaction = await conn.BeginTransactionAsync();

            try
            {
                var result = await action(conn, transaction);
                await transaction.CommitAsync();
                return result;
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public void Dispose()
        {
            _connection?.Dispose();
        }
    }
}
