using System;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace CWMS_API.Models;

[BsonIgnoreExtraElements]
public class SensorData
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }
    [BsonElement("mac_address")]
    public string MacAddress { get; set; } = null!;
    [BsonElement("container_iso_code")]
    public string? ContainerIsoCode { get; set; }
    [BsonElement("ledger_id")]
    public Guid? LedgerId { get; set; }
    [BsonElement("temperature")]
    public double Temperature { get; set; }
    [BsonElement("humidity")]
    public double Humidity { get; set; }
    [BsonElement("timestamp")]
    public DateTime Timestamp { get; set; }
}
