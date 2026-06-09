using PurchaseRequestApi.DTOs.Auth;

namespace PurchaseRequestApi.Interfaces;

public interface IAuthService
{
    Task<TokenResponseDto> RegisterAsync(RegisterDto dto);
    Task<TokenResponseDto> LoginAsync(LoginDto dto);
}
