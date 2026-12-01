using System.ComponentModel.DataAnnotations;
using PurchaseRequestApi.Enums;
using PurchaseRequestApi.Helpers;

namespace PurchaseRequestApi.DTOs.PurchaseRequest;

public record PurchaseRequestDto(
    Guid Id,
    string RequestNumber,
    string Supplier,
    string? Description,
    string AlmoxarifadoName,
    string AlmoxarifadoCode,
    Guid RequesterId,
    string RequesterName,
    Guid? BuyerId,
    string? BuyerName,
    string Status,
    string[] NextAllowedStatuses,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    IEnumerable<PurchaseItemDto> Items,
    DateTime? FirstOpenedAt,
    string? FirstOpenedByName
);

public record PurchaseItemDto(
    Guid Id,
    string? OldSystemCode,
    string? NewSystemCode,
    string ProductName,
    string? Description,
    decimal Quantity,
    string UnitOfMeasure,
    string? Supplier,
    string? OrderNumber
);

public record PurchaseItemInputDto(
    Guid? Id,
    string? OldSystemCode,
    string? NewSystemCode,
    [Required, MaxLength(255), NoHtml] string ProductName,
    [NoHtml] string? Description,
    [Range(0.001, double.MaxValue, ErrorMessage = "Quantidade deve ser maior que zero.")] decimal Quantity,
    [Required] UnitOfMeasure UnitOfMeasure,
    [NoHtml, MaxLength(255)] string? Supplier,
    [NoHtml, MaxLength(100)] string? OrderNumber
);

public record CreatePurchaseRequestDto(
    [Required] Guid AlmoxarifadoId,
    [Required, MinLength(1), MaxLength(255), NoHtml] string Supplier,
    [NoHtml, MaxLength(2000)] string? Description,
    [Required, MinLength(1)] IEnumerable<PurchaseItemInputDto> Items
);

public record UpdateByRequesterDto(
    [Required, MinLength(1), MaxLength(255), NoHtml] string Supplier,
    [NoHtml, MaxLength(2000)] string? Description,
    [Required, MinLength(1)] IEnumerable<PurchaseItemInputDto> Items,
    [Required, MinLength(5)] string Justification
);

public record UpdateByBuyerDto(
    Guid? BuyerId,
    IEnumerable<PurchaseItemInputDto>? Items,
    string? Status,
    [Required, MinLength(5)] string Justification
);

public record ChangeStatusDto(
    [Required] string NewStatus,
    [Required, MinLength(5)] string Justification
);

public record RecusarPurchaseRequestDto(
    [Required, MinLength(5)] string Justification
);

public record PagedResult<T>(
    IEnumerable<T> Items,
    int TotalCount,
    int Page,
    int PageSize,
    int TotalPages
);
