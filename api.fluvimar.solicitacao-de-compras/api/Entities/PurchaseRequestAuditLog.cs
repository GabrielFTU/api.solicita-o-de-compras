namespace PurchaseRequestApi.Entities;

public sealed class PurchaseRequestAuditLog
{
    private PurchaseRequestAuditLog() { }

    public Guid Id { get; private set; }
    public Guid PurchaseRequestId { get; private set; }
    public PurchaseRequest PurchaseRequest { get; private set; } = null!;
    public Guid ChangedByUserId { get; private set; }
    public User ChangedByUser { get; private set; } = null!;
    public string ChangedByName { get; private set; } = string.Empty;
    public string Justification { get; private set; } = string.Empty;

    /// <summary>JSON: [{ "Field": "", "OldValue": "", "NewValue": "" }]</summary>
    public string ChangesJson { get; private set; } = "[]";

    public DateTime ChangedAt { get; private set; }

    public static PurchaseRequestAuditLog Create(
        Guid purchaseRequestId,
        Guid changedByUserId,
        string changedByName,
        string justification,
        string changesJson)
        => new()
        {
            Id = Guid.NewGuid(),
            PurchaseRequestId = purchaseRequestId,
            ChangedByUserId = changedByUserId,
            ChangedByName = changedByName,
            Justification = justification,
            ChangesJson = changesJson,
            ChangedAt = DateTime.UtcNow
        };
}
