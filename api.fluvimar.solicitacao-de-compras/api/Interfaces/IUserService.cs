using PurchaseRequestApi.DTOs.Users;

namespace PurchaseRequestApi.Interfaces;

public interface IUserService
{
    Task<IEnumerable<UserDto>> GetAllAsync();
    Task<UserDto> GetByIdAsync(Guid id);
    Task<UserDto> CreateAsync(CreateUserDto dto);
    Task<UserDto> UpdateAsync(Guid id, UpdateUserDto dto);
    Task DeleteAsync(Guid id);
    Task SetAlmoxarifadosAsync(Guid userId, Guid[] almoxarifadoIds);
}
