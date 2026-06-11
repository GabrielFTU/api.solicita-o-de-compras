namespace PurchaseRequestApi.Entities;

public sealed class ReceiptAuditLog
{
    private ReceiptAuditLog() { }

    public Guid Id { get; private set; }
    public Guid ReceiptId { get; private set; }
    public Receipt Receipt { get; private set; } = null!;
    public Guid ActionByUserId { get; private set; }
    public User ActionByUser { get; private set; } = null!;
    public string ActionByName { get; private set; } = string.Empty;

    /// <summary>CREATE | UPDATE | DELETE | PRINT</summary>
    public string Action { get; private set; } = string.Empty;

    /// <summary>JSON snapshot of changes (empty array for CREATE/DELETE/PRINT)</summary>
    public string ChangesJson { get; private set; } = "[]";

    public DateTime OccurredAt { get; private set; }

    public static ReceiptAuditLog Create(
        Guid receiptId, Guid userId, string userName,
        string action, string changesJson = "[]")
        => new()
        {
            Id            = Guid.NewGuid(),
            ReceiptId     = receiptId,
            ActionByUserId = userId,
            ActionByName  = userName,
            Action        = action,
            ChangesJson   = changesJson,
            OccurredAt    = DateTime.UtcNow
        };
}
