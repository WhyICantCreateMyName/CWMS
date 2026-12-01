using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class Container
{
    public string IsoCode { get; set; } = null!;

    public string SizeType { get; set; } = null!;

    public decimal MaxPayload { get; set; }

    public string? Status { get; set; }
    public DateTime CreateAt { get; set; } = DateTime.UtcNow;

    public decimal TareWeight { get; set; }

    public virtual ICollection<InventoryLedger> InventoryLedgers { get; set; } = new List<InventoryLedger>();

    public virtual ICollection<JobOrder> JobOrders { get; set; } = new List<JobOrder>();
}

public static class ContainerIsoMapping
{
    // Ký tự 1: Chiều dài (Length)
    public static readonly Dictionary<char, int> LengthMap = new()
        {
            { '2', 20 },
            { '3', 30 },
            { '4', 40 },
            { 'L', 45 },
            { 'M', 48 }
        };

    // Ký tự 2: Chiều cao/Rộng (Height)
    public static readonly Dictionary<char, decimal> HeightMap = new()
        {
            { '0', 8.0m },
            { '2', 8.5m },
            { '4', 9.0m },
            { '5', 9.5m },  // High Cube
            { '6', 9.6m },  // > 9.5m
            { '8', 4.25m }, // Half height
            { '9', 4.0m }   // <= 4m
        };

    // Ký tự 3 & 4: Loại thiết bị (Type)
    public static readonly Dictionary<string, TypeSpecs> TypeMap = new()
        {
            // General Purpose (Hàng khô thường)
            { "G0", new("General Purpose (Openings at one or both ends)", false, "Dry") },
            { "G1", new("General Purpose (Passive vents)", false, "Dry") },
            { "G2", new("General Purpose (Openings at one or both ends + vents)", false, "Dry") },
            { "G3", new("General Purpose (Openings at one or both ends, vents, test 1)", false, "Dry") },
            { "HC", new("High Cube (Dry container)", false, "Dry") },
            
            // Refrigerated / Thermal (Hàng lạnh / Cách nhiệt)
            { "R0", new("Refrigerated (Mechanically refrigerated)", true, "Reefer") },
            { "R1", new("Refrigerated & Heated (Mechanically)", true, "Reefer") },
            { "R2", new("Refrigerated & Heated (Self-powered)", true, "Reefer") },
            { "R3", new("Refrigerated & Heated (Self-powered)", true, "Reefer") },
            { "H0", new("Refrigerated/Thermal (Removable equipment)", true, "Thermal") },
            { "H1", new("Refrigerated/Thermal (Passive)", true, "Thermal") },
            { "H2", new("Refrigerated/Thermal (Passive)", true, "Thermal") },

            // Open Top (Hở nóc)
            { "U0", new("Open Top (Opening at one or both ends)", false, "OpenTop") },
            { "U1", new("Open Top (Opening at one or both ends + removable top)", false, "OpenTop") },
            { "U2", new("Open Top (Opening at one or both ends + solid top)", false, "OpenTop") },

            // Platform / Flat Rack (Phẳng / Không vách)
            { "P0", new("Platform (Flat)", false, "FlatRack") },
            { "P1", new("Flat Rack (Two complete and fixed ends)", false, "FlatRack") },
            { "P2", new("Flat Rack (Fixed posts)", false, "FlatRack") },
            { "P3", new("Flat Rack (Folding ends)", false, "FlatRack") },
            { "P4", new("Flat Rack (Folding posts)", false, "FlatRack") },

            // Tank (Bồn)
            { "T0", new("Tank (Non-dangerous liquids)", false, "Tank") },
            { "T1", new("Tank (Non-dangerous liquids)", false, "Tank") },
            { "T2", new("Tank (Non-dangerous liquids)", false, "Tank") },
            { "T3", new("Tank (Dangerous liquids)", false, "Tank") },
            { "T4", new("Tank (Dangerous liquids)", false, "Tank") },
            { "T5", new("Tank (Dangerous liquids)", false, "Tank") },
            { "T6", new("Tank (Dangerous liquids)", false, "Tank") },
            { "T7", new("Tank (Gases)", false, "Tank") },
            { "T8", new("Tank (Gases)", false, "Tank") },

            // Dry Bulk (Hàng rời)
            { "S0", new("Dry Bulk", false, "Bulk") },
            { "S1", new("Dry Bulk", false, "Bulk") },
            { "S2", new("Dry Bulk", false, "Bulk") },

            // Ventilated (Thông gió chủ động)
            { "V0", new("Ventilated (Non-mechanical)", false, "Ventilated") },
            { "V2", new("Ventilated (Mechanical)", false, "Ventilated") }
        };

    // Hàm ghép nối và trích xuất thông tin
    public static ContainerSpecs Parse(string sizeTypeCode)
    {
        if (string.IsNullOrWhiteSpace(sizeTypeCode) || sizeTypeCode.Length != 4)
            return null;

        char lengthChar = sizeTypeCode[0];
        char heightChar = sizeTypeCode[1];
        string typeStr = sizeTypeCode.Substring(2, 2);

        var lengthFt = LengthMap.GetValueOrDefault(lengthChar, 0);
        var heightFt = HeightMap.GetValueOrDefault(heightChar, 0m);
        
        // Nếu là mã High Cube (HC) thì mặc định cao 9.5ft
        if (typeStr.Equals("HC", StringComparison.OrdinalIgnoreCase))
        {
            heightFt = 9.5m;
        }

        var typeSpecs = TypeMap.GetValueOrDefault(typeStr.ToUpperInvariant(), new TypeSpecs("Unknown", false, "Unknown"));

        return new ContainerSpecs
        {
            SizeTypeCode = sizeTypeCode,
            LengthFt = lengthFt,
            HeightFt = heightFt,
            Description = typeSpecs.Description,
            IsReefer = typeSpecs.IsReefer,
            Category = typeSpecs.Category,
            TeuFactor = lengthFt >= 40 ? 2.0m : 1.0m
        };
    }
}

public record TypeSpecs(string Description, bool IsReefer, string Category);

public class ContainerSpecs
{
    public string SizeTypeCode { get; set; }
    public int LengthFt { get; set; }
    public decimal HeightFt { get; set; }
    public string Description { get; set; }
    public bool IsReefer { get; set; }
    public string Category { get; set; }
    public decimal TeuFactor { get; set; }
}

public static class ContainerDamageTypes
{
    public const string DENT = "DENT";               // Móp méo
    public const string SCRATCH = "SCRATCH";         // Trầy xước
    public const string HOLE = "HOLE";               // Thủng vỏ
    public const string RUST = "RUST";               // Rỉ sét
    public const string BROKEN_LOCK = "BROKEN_LOCK"; // Hỏng khóa/cửa cont
    public const string OTHER = "OTHER";             // Lỗi khác
}

