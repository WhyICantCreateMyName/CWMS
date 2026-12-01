using System;

namespace CWMS_API.Models
{
    public class JobProgress
    {
        public Guid ProgressId { get; set; }
        public Guid JobId { get; set; }
        public string Status { get; set; } = null!;
        public DateTime CompletedAt { get; set; } = DateTime.UtcNow;

        public virtual JobOrder Job { get; set; } = null!;
    }
}
