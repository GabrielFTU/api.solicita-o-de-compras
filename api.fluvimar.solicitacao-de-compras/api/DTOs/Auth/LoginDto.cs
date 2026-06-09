using System.ComponentModel.DataAnnotations;

namespace PurchaseRequestApi.DTOs.Auth;

public record LoginDto(
    [Required] string Username,
    [Required] string Password
);
