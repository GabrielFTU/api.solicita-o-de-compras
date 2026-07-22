namespace PurchaseRequestApi.Entities;

public sealed class NfeRequestAuditLog
{
    private NfeRequestAuditLog() { }

    public Guid Id { get; private set; }
    public Guid NfeRequestId { get; private set; }
    public NfeRequest NfeRequest { get; private set; } = null!;
    public Guid ActionByUserId { get; private set; }
    public User ActionByUser { get; private set; } = null!;
    public string ActionByName { get; private set; } = string.Empty;

    /// <summary>CREATE | UPDATE | DELETE | LANCAR | RECUSAR</summary>
    public string Action { get; private set; } = string.Empty;

    /// <summary>JSON snapshot of changes (empty array for CREATE/DELETE)</summary>
    public string ChangesJson { get; private set; } = "[]";

    public DateTime OccurredAt { get; private set; }

    public static NfeRequestAuditLog Create(
        Guid nfeRequestId, Guid userId, string userName,
        string action, string changesJson = "[]")
        => new()
        {
            Id             = Guid.NewGuid(),
            NfeRequestId   = nfeRequestId,
            ActionByUserId = userId,
            ActionByName   = userName,
            Action         = action,
            ChangesJson    = changesJson,
            OccurredAt     = DateTime.UtcNow
        };
}
