namespace PurchaseRequestApi.DTOs.PurchaseRequest;

public record AuditLogDto(
    Guid Id,
    string ChangedByName,
    string Justification,
    IEnumerable<FieldChangeDto> Changes,
    DateTime ChangedAt
);

public record FieldChangeDto(
    string Field,
    string? OldValue,
    string? NewValue
);
