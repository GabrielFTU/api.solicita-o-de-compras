using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Data;
using PurchaseRequestApi.DTOs.Users;
using PurchaseRequestApi.Entities;
using PurchaseRequestApi.Enums;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Services;

public class UserService(AppDbContext db) : IUserService
{
    public async Task<IEnumerable<UserDto>> GetAllAsync()
    {
        var users = await db.Users
            .Include(u => u.Funcao)
            .Include(u => u.UserAlmoxarifados)
            .OrderBy(u => u.Name)
            .ToListAsync();
        return users.Select(ToDto);
    }

    public async Task<UserDto> GetByIdAsync(Guid id)
    {
        var user = await db.Users
            .Include(u => u.Funcao)
            .Include(u => u.UserAlmoxarifados)
            .FirstOrDefaultAsync(u => u.Id == id)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");
        return ToDto(user);
    }

    public async Task<UserDto> CreateAsync(CreateUserDto dto)
    {
        var username = dto.Username.Trim().ToLower();
        if (await db.Users.AnyAsync(u => u.Username == username))
            throw new InvalidOperationException("Nome de usuário já está em uso.");

        FuncaoDefinition? funcao = null;
        if (dto.FuncaoId.HasValue)
        {
            funcao = await db.FuncaoDefinitions.FindAsync(dto.FuncaoId.Value)
                ?? throw new KeyNotFoundException("Função não encontrada.");
        }

        var role = funcao != null ? FuncaoService.DeriveRole(funcao.Permissions) : UserRole.Solicitante;
        var user = User.Create(dto.Name, username, BCrypt.Net.BCrypt.HashPassword(dto.Password), role);

        if (dto.FuncaoId.HasValue)
            user.SetFuncao(dto.FuncaoId.Value, role);

        db.Users.Add(user);
        await db.SaveChangesAsync();

        if (dto.AlmoxarifadoIds?.Length > 0)
            await SetAlmoxarifadosAsync(user.Id, dto.AlmoxarifadoIds);

        await db.Entry(user).Reference(u => u.Funcao).LoadAsync();
        await db.Entry(user).Collection(u => u.UserAlmoxarifados).LoadAsync();
        return ToDto(user);
    }

    public async Task<UserDto> UpdateAsync(Guid id, UpdateUserDto dto)
    {
        var user = await db.Users
            .Include(u => u.Funcao)
            .Include(u => u.UserAlmoxarifados)
            .FirstOrDefaultAsync(u => u.Id == id)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        FuncaoDefinition? funcao = null;
        if (dto.FuncaoId.HasValue)
        {
            funcao = await db.FuncaoDefinitions.FindAsync(dto.FuncaoId.Value)
                ?? throw new KeyNotFoundException("Função não encontrada.");
        }

        var role = funcao != null ? FuncaoService.DeriveRole(funcao.Permissions) : user.Role;
        user.Update(dto.Name, dto.FuncaoId, role);

        if (!string.IsNullOrWhiteSpace(dto.Password))
            user.UpdatePassword(BCrypt.Net.BCrypt.HashPassword(dto.Password));

        await db.SaveChangesAsync();

        if (dto.AlmoxarifadoIds is not null)
            await SetAlmoxarifadosAsync(id, dto.AlmoxarifadoIds);

        await db.Entry(user).Reference(u => u.Funcao).LoadAsync();
        await db.Entry(user).Collection(u => u.UserAlmoxarifados).LoadAsync();
        return ToDto(user);
    }

    public async Task DeleteAsync(Guid id)
    {
        var user = await db.Users.FindAsync(id)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        if (user.Role == UserRole.Admin)
        {
            var adminCount = await db.Users.CountAsync(u => u.Role == UserRole.Admin && u.IsActive);
            if (adminCount <= 1)
                throw new InvalidOperationException("Não é possível excluir o único administrador do sistema.");
        }

        db.Users.Remove(user);
        await db.SaveChangesAsync();
    }

    public async Task SetAlmoxarifadosAsync(Guid userId, Guid[] almoxarifadoIds)
    {
        var existing = await db.UserAlmoxarifados
            .Where(ua => ua.UserId == userId)
            .ToListAsync();
        db.UserAlmoxarifados.RemoveRange(existing);

        foreach (var almoxId in almoxarifadoIds.Distinct())
        {
            if (await db.Almoxarifados.AnyAsync(a => a.Id == almoxId))
                db.UserAlmoxarifados.Add(UserAlmoxarifado.Create(userId, almoxId));
        }

        await db.SaveChangesAsync();
    }

    private static UserDto ToDto(User u) =>
        new(u.Id, u.Name, u.Username, u.FuncaoId, u.Funcao?.Name, u.IsActive, u.CreatedAt,
            u.UserAlmoxarifados.Select(ua => ua.AlmoxarifadoId).ToArray());
}
