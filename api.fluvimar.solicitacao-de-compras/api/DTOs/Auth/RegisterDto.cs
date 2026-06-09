using System.ComponentModel.DataAnnotations;
using PurchaseRequestApi.Enums;

namespace PurchaseRequestApi.DTOs.Auth;

public record RegisterDto(
    [Required, MinLength(2)] string Name,
    [Required, MinLength(3), MaxLength(50)] string Username,
    [Required, MinLength(6)] string Password,
    UserRole Role = UserRole.Solicitante
);
