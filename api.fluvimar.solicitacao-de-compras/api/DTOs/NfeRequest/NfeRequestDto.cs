using System.ComponentModel.DataAnnotations;
using PurchaseRequestApi.DTOs.PurchaseRequest;
using PurchaseRequestApi.Helpers;

namespace PurchaseRequestApi.DTOs.NfeRequest;

public record NfeRequestDto(
    Guid      Id,
    int       NfeRequestNumber,
    string    TipoLancamento,
    string?   NfeNumero,
    string    Fornecedor,
    string    Prioridade,
    Guid?     PurchaseRequestId,
    string?   PurchaseRequestNumber,
    string    Status,
    string?   JustificativaRecusa,
    string    RequestedByName,
    DateTime  CreatedAt,
    string?   ProcessedByName,
    DateTime? ProcessedAt,
    DateTime  UpdatedAt
);

public record CreateNfeRequestDto(
    [Required] string TipoLancamento,
    string? NfeNumero,
    [Required, MinLength(2), MaxLength(200), NoHtml] string Fornecedor,
    [Required] string Prioridade,
    Guid? PurchaseRequestId
);

public record UpdateNfeRequestDto(
    [Required] string TipoLancamento,
    string? NfeNumero,
    [Required, MinLength(2), MaxLength(200), NoHtml] string Fornecedor,
    [Required] string Prioridade,
    Guid? PurchaseRequestId
);

public record RecusarNfeDto(
    [Required, MinLength(5), MaxLength(500), NoHtml] string Justificativa
);

public record NfeRequestAuditLogDto(
    Guid     Id,
    string   Action,
    string   ActionByName,
    IEnumerable<FieldChangeDto> Changes,
    DateTime OccurredAt
);
