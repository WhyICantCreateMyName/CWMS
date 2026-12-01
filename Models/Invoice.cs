using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class Invoice
{
    public Guid InvoiceId { get; set; }

    public string InvoiceNumber { get; set; } = null!;

    public Guid ContractId { get; set; }

    private Guid? _customerId;
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public Guid CustomerId 
    { 
        get => _customerId ?? Contract?.CustomerId ?? Guid.Empty; 
        set => _customerId = value; 
    }

    public DateOnly PeriodStart { get; set; }

    public DateOnly PeriodEnd { get; set; }

    public DateOnly IssueDate { get; set; }

    public DateOnly DueDate { get; set; }

    public decimal Subtotal { get; set; }

    public decimal? VatRate { get; set; }

    public decimal VatAmount { get; set; }

    public decimal TotalAmount { get; set; }

    public string? Status { get; set; }

    public string? PdfUrl { get; set; }

    public DateTime? CreateAt { get; set; }

    public virtual Contract Contract { get; set; } = null!;

    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public virtual Customer? Customer 
    { 
        get => Contract?.Customer; 
        set { }
    }

    public virtual ICollection<InvoiceLine> InvoiceLines { get; set; } = new List<InvoiceLine>();
}
