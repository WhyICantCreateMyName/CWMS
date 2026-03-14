using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CWMS_API.Models
{
    [Table("inventory_ledger")]
    public class InventoryLedger
    {
        [Key]
        [Column("ledger_id")]
        public Guid LedgerId { get; set; }

        [Required]
        [MaxLength(11)]
        [Column("iso_code")]
        public string IsoCode { get; set; } = string.Empty;

        [Column("block_id")]
        public int BlockId { get; set; }

        [Column("type_id")]
        public short? TypeId { get; set; }

        [Column("gate_in_time")]
        public DateTimeOffset GateInTime { get; set; }

        [Column("gate_out_time")]
        public DateTimeOffset? GateOutTime { get; set; }

        [Required]
        [MaxLength(20)]
        [Column("status")]
        public string Status { get; set; } = string.Empty;

        [Column("blocked_bay")]
        public int? BlockedBay { get; set; }

        // ==========================================
        // ÁNH XẠ TỌA ĐỘ POINTZ (X, Y, Z)
        // ==========================================
        [Column("occupied_pos")]
        public int[,,]? OccupiedPos { get; set; }

        [Column("contract_id")]
        public Guid ContractId { get; set; }
    }
}
