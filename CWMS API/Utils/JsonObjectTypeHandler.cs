using System.Data;
using System.Text.Json;
using System.Text;
using Dapper;
using Npgsql;

namespace CWMS_API.Utils
{
    public class JsonObjectTypeHandler<T> : SqlMapper.TypeHandler<T>
    {
        private readonly JsonSerializerOptions _options;

        public JsonObjectTypeHandler()
        {
            _options = new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true,
                PropertyNamingPolicy = SnakeCaseNamingPolicy.Instance,
                ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles
            };

        }

        public override void SetValue(IDbDataParameter parameter, T value)
        {
            if (value == null)
            {
                parameter.Value = DBNull.Value;
                return;
            }

            parameter.Value = JsonSerializer.Serialize(value, _options);

            if (parameter is NpgsqlParameter npgsqlParam)
            {
                npgsqlParam.NpgsqlDbType = NpgsqlTypes.NpgsqlDbType.Jsonb;
            }
        }

        public override T Parse(object value)
        {
            if (value == null || value is DBNull) return default!;

            return JsonSerializer.Deserialize<T>(value.ToString()!, _options)!;
        }
    }

    /// <summary>
    /// JsonNamingPolicy chuyển PascalCase → snake_case_lower
    /// Ví dụ: UserId → user_id, FullName → full_name, CreatedAt → created_at
    /// </summary>
    public class SnakeCaseNamingPolicy : JsonNamingPolicy
    {
        public static readonly SnakeCaseNamingPolicy Instance = new();

        public override string ConvertName(string name)
        {
            if (string.IsNullOrEmpty(name)) return name;

            var sb = new StringBuilder(name.Length + name.Length / 5);

            for (int i = 0; i < name.Length; i++)
            {
                char c = name[i];

                if (char.IsUpper(c))
                {
                    if (i > 0) sb.Append('_');
                    sb.Append(char.ToLowerInvariant(c));
                }
                else
                {
                    sb.Append(c);
                }
            }

            return sb.ToString();
        }
    }
}