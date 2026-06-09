using PurchaseRequestApi.DTOs.Almoxarifado;

namespace PurchaseRequestApi.Interfaces;

public interface IAlmoxarifadoService
{
    Task<IEnumerable<AlmoxarifadoDto>> GetAllAsync();
    Task<AlmoxarifadoDto> GetByIdAsync(Guid id);
    Task<AlmoxarifadoDto> CreateAsync(CreateAlmoxarifadoDto dto);
    Task AssignUserAsync(Guid almoxarifadoId, Guid userId);
    Task RemoveUserAsync(Guid almoxarifadoId, Guid userId);
    Task<IEnumerable<AlmoxarifadoDto>> GetByUserAsync(Guid userId, string userRole);
}
