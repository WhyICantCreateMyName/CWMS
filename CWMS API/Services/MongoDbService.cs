using MongoDB.Driver;
using MongoDB.Bson;
using CWMS_API.Models;

namespace CWMS_API.Services
{
    public class MongoDbService
    {
        private readonly IMongoCollection<SensorData> _sensorDataCollection;

        public MongoDbService(IConfiguration configuration)
        {
            var connectionString = configuration.GetSection("MongoDbSettings:ConnectionString").Value;
            var databaseName = configuration.GetSection("MongoDbSettings:DatabaseName").Value;

            var client = new MongoClient(connectionString);
            var database = client.GetDatabase(databaseName);

            _sensorDataCollection = database.GetCollection<SensorData>("SensorLogs");
        }

        public async Task CreateAsync(SensorData sensorData)
        {
            await _sensorDataCollection.InsertOneAsync(sensorData);
        }

        public async Task<List<SensorData>> GetAsync()
        {
            return await _sensorDataCollection.Find(_ => true).ToListAsync();
        }

        public async Task<List<SensorData>> GetLatestForEachDeviceAsync()
        {
            var pipeline = new List<BsonDocument>
            {
                new BsonDocument("$sort", new BsonDocument("timestamp", -1)),
                new BsonDocument("$group", new BsonDocument
                {
                    { "_id", "$mac_address" },
                    { "latest", new BsonDocument("$first", "$$ROOT") }
                }),
                new BsonDocument("$replaceRoot", new BsonDocument("newRoot", "$latest"))
            };

            var cursor = await _sensorDataCollection.AggregateAsync<SensorData>(pipeline);
            return await cursor.ToListAsync();
        }
        public async Task<(List<SensorData> Data, long Total)> GetHistoryByContainerAsync(string isoCode, int page, int limit)
        {
            var filter = Builders<SensorData>.Filter.Eq(s => s.ContainerIsoCode, isoCode);
            var total = await _sensorDataCollection.CountDocumentsAsync(filter);

            var data = await _sensorDataCollection.Find(filter)
                .SortByDescending(s => s.Timestamp)
                .Skip((page - 1) * limit)
                .Limit(limit)
                .ToListAsync();

            return (data, total);
        }
    }
}
