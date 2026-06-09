using System.ComponentModel.DataAnnotations;

namespace PurchaseRequestApi.DTOs.Users;

public record UpdateUserDto(
    [Required, StringLength(100, MinimumLength = 2)] string Name,
    Guid? FuncaoId,
    [StringLength(100, MinimumLength = 6)] string? Password,
    Guid[]? AlmoxarifadoIds
);
