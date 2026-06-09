using PurchaseRequestApi.DTOs.Funcoes;

namespace PurchaseRequestApi.Interfaces;

public interface IFuncaoService
{
    Task<IEnumerable<FuncaoDto>> GetAllAsync();
    Task<FuncaoDto> GetByIdAsync(Guid id);
    Task<FuncaoDto> CreateAsync(CreateFuncaoDto dto);
    Task<FuncaoDto> UpdateAsync(Guid id, UpdateFuncaoDto dto);
    Task DeleteAsync(Guid id);
}
