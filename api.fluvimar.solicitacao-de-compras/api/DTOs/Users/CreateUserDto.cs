using System.ComponentModel.DataAnnotations;

namespace PurchaseRequestApi.DTOs.Users;

public record CreateUserDto(
    [Required, StringLength(100, MinimumLength = 2)] string Name,
    [Required, StringLength(50, MinimumLength = 3)] string Username,
    [Required, StringLength(100, MinimumLength = 6)] string Password,
    Guid? FuncaoId,
    Guid[]? AlmoxarifadoIds
);
