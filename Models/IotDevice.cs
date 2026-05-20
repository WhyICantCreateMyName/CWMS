using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CWMS_API.Models
{
    [Table("iot_devices")]
    public class IotDevice
    {
        [Key]
        [Column("mac_address")]
        public string MacAddress { get; set; } = null!;

        [Column("device_name")]
        public string? DeviceName { get; set; }

        [Column("status")]
        public string Status { get; set; } = "AVAILABLE"; // AVAILABLE, MAINTENANCE, LOST

        [Column("last_seen")]
        public DateTime? LastSeen { get; set; }

        [Column("container_iso_code")]
        public string? ContainerIsoCode { get; set; }

        [ForeignKey("ContainerIsoCode")]
        public virtual Container? Container { get; set; }
    }
}
