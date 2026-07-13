namespace PurchaseRequestApi.DTOs.Auth;

public record TokenResponseDto(
    Guid Id,
    string Token,
    string Name,
    string Username,
    string Role,
    DateTime ExpiresAt,
    string[] Permissions
);
