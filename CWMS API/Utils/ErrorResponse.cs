namespace CWMS_API.Utils
{
    public class ErrorResponse
    {
        public bool Success { get; set; } = false;
        public string Message { get; set; } = string.Empty;
        public string? Field { get; set; }
        public string? Detail { get; set; } // For debugging in dev mode
    }
}
