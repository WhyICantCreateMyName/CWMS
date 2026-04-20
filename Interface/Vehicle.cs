namespace CWMS_API.Interface
{
    public class Vehicle
    {
        public long TotalCount { get; set; }
        public int VehicleId { get; set; }
        public string LicensePlate { get; set; } = string.Empty;
        public string VehicleType { get; set; } = string.Empty;
        public bool IsInternal { get; set; }
        public string Status { get; set; } = string.Empty;
    }
}
