using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace CWMS_API.Models;

public partial class Customer
{
    public Guid CustomerId { get; set; }

    public string? Email { get; set; }

    public string? Phone { get; set; }

    public string CompanyName { get; set; } = null!;

    public string? TaxCode { get; set; }

    public string? Status { get; set; }

    [JsonIgnore]
    public virtual ICollection<Contract> Contracts { get; set; } = new List<Contract>();

    [JsonIgnore]
    public virtual ICollection<Invoice> Invoices { get; set; } = new List<Invoice>();
}
