using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Helpers;

namespace PurchaseRequestApi.Entities;

public sealed class Receipt
{
    private Receipt() { }

    public Guid Id { get; private set; }
    public int ReceiptNumber { get; private set; }

    public string EmitterName { get; private set; } = string.Empty;
    public string DocumentType { get; private set; } = string.Empty;
    public string Document { get; private set; } = string.Empty;
    public decimal Amount { get; private set; }
    public string AmountInWords { get; private set; } = string.Empty;
    public string ReferringTo { get; private set; } = string.Empty;
    public DateTime IssuedAt { get; private set; }

    public Guid IssuedById { get; private set; }
    public User IssuedBy { get; private set; } = null!;
    public string IssuedByName { get; private set; } = string.Empty;

    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    private List<ReceiptAuditLog> _auditLogs = [];
    [BackingField(nameof(_auditLogs))]
    public IReadOnlyCollection<ReceiptAuditLog> AuditLogs => _auditLogs;

    public static Receipt Create(
        string emitterName, string documentType, string document,
        decimal amount, string amountInWords, string referringTo,
        DateTime issuedAt, Guid issuedById, string issuedByName) => new()
    {
        Id           = Guid.NewGuid(),
        EmitterName  = emitterName.Trim(),
        DocumentType = documentType,
        Document     = document.Trim(),
        Amount       = amount,
        AmountInWords = amountInWords.Trim(),
        ReferringTo  = referringTo.Trim(),
        IssuedAt     = issuedAt,
        IssuedById   = issuedById,
        IssuedByName = issuedByName,
        CreatedAt    = DateTime.UtcNow,
        UpdatedAt    = DateTime.UtcNow
    };

    public List<FieldChange> Update(
        string emitterName, string documentType, string document,
        decimal amount, string amountInWords, string referringTo, DateTime issuedAt)
    {
        var changes = new List<FieldChange>();
        void Add(FieldChange? c) { if (c is not null) changes.Add(c); }

        Add(Diff("Emitente",       EmitterName,  emitterName.Trim(),  v => EmitterName  = v));
        Add(Diff("Tipo Documento", DocumentType, documentType,         v => DocumentType = v));
        Add(Diff("Documento",      Document,     document.Trim(),      v => Document     = v));
        Add(Diff("Referente a",    ReferringTo,  referringTo.Trim(),   v => ReferringTo  = v));

        if (Amount != amount)
        {
            changes.Add(new FieldChange("Valor", Amount.ToString("F2"), amount.ToString("F2")));
            Amount        = amount;
            AmountInWords = amountInWords.Trim();
        }
        if (IssuedAt != issuedAt)
        {
            changes.Add(new FieldChange("Data de emissão", IssuedAt.ToString("o"), issuedAt.ToString("o")));
            IssuedAt = issuedAt;
        }
        if (changes.Count > 0) UpdatedAt = DateTime.UtcNow;
        return changes;
    }

    private static FieldChange? Diff(string label, string oldVal, string newVal, Action<string> setter)
    {
        if (oldVal == newVal) return null;
        setter(newVal);
        return new FieldChange(label, oldVal, newVal);
    }
}
