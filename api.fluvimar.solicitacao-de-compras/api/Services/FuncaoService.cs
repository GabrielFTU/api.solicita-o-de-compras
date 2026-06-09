using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Data;
using PurchaseRequestApi.DTOs.Funcoes;
using PurchaseRequestApi.Entities;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Services;

public class FuncaoService(AppDbContext db) : IFuncaoService
{
    public async Task<IEnumerable<FuncaoDto>> GetAllAsync()
    {
        var funcoes = await db.FuncaoDefinitions.OrderBy(f => f.Name).ToListAsync();
        return funcoes.Select(ToDto);
    }

    public async Task<FuncaoDto> GetByIdAsync(Guid id)
    {
        var funcao = await db.FuncaoDefinitions.FindAsync(id)
            ?? throw new KeyNotFoundException("Função não encontrada.");
        return ToDto(funcao);
    }

    public async Task<FuncaoDto> CreateAsync(CreateFuncaoDto dto)
    {
        var nome = dto.Name.Trim();
        if (await db.FuncaoDefinitions.AnyAsync(f => f.Name.ToLower() == nome.ToLower()))
            throw new InvalidOperationException("Já existe uma função com esse nome.");

        var funcao = FuncaoDefinition.Create(nome, dto.Permissions ?? []);
        db.FuncaoDefinitions.Add(funcao);
        await db.SaveChangesAsync();
        return ToDto(funcao);
    }

    public async Task<FuncaoDto> UpdateAsync(Guid id, UpdateFuncaoDto dto)
    {
        var funcao = await db.FuncaoDefinitions.FindAsync(id)
            ?? throw new KeyNotFoundException("Função não encontrada.");

        var nome = dto.Name.Trim();
        if (await db.FuncaoDefinitions.AnyAsync(f => f.Id != id && f.Name.ToLower() == nome.ToLower()))
            throw new InvalidOperationException("Já existe uma função com esse nome.");

        funcao.Update(nome, dto.Permissions ?? []);

        // Rederiva o Role de todos os usuários vinculados a esta função
        var users = await db.Users.Where(u => u.FuncaoId == id).ToListAsync();
        var newRole = DeriveRole(dto.Permissions ?? []);
        foreach (var u in users)
            u.UpdateRole(newRole);

        await db.SaveChangesAsync();
        return ToDto(funcao);
    }

    public async Task DeleteAsync(Guid id)
    {
        var funcao = await db.FuncaoDefinitions.FindAsync(id)
            ?? throw new KeyNotFoundException("Função não encontrada.");

        if (await db.Users.AnyAsync(u => u.FuncaoId == id))
            throw new InvalidOperationException("Não é possível excluir uma função que possui usuários vinculados.");

        db.FuncaoDefinitions.Remove(funcao);
        await db.SaveChangesAsync();
    }

    public static Enums.UserRole DeriveRole(IEnumerable<string> permissions)
    {
        var perms = permissions.ToList();
        if (perms.Contains("gerenciar_usuarios")) return Enums.UserRole.Admin;
        if (perms.Contains("alterar_status") || perms.Contains("editar_compras")) return Enums.UserRole.Comprador;
        return Enums.UserRole.Solicitante;
    }

    private static FuncaoDto ToDto(FuncaoDefinition f) =>
        new(f.Id, f.Name, [.. f.Permissions], f.CreatedAt);
}
