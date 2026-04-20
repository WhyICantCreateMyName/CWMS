namespace CWMS_API.Interface
{
    public class CargoType
    {
        public long TotalCount { get; set; }
        public short TypeId { get; set; }
        public string TypeName { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
    }
}
