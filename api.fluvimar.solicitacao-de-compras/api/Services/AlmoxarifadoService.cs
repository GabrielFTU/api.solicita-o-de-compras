using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Data;
using PurchaseRequestApi.DTOs.Almoxarifado;
using PurchaseRequestApi.Entities;
using PurchaseRequestApi.Enums;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Services;

public class AlmoxarifadoService(AppDbContext db) : IAlmoxarifadoService
{
    public async Task<IEnumerable<AlmoxarifadoDto>> GetAllAsync()
    {
        var list = await db.Almoxarifados.OrderBy(a => a.Name).ToListAsync();
        return list.Select(ToDto);
    }

    public async Task<AlmoxarifadoDto> GetByIdAsync(Guid id)
    {
        var entity = await db.Almoxarifados.FindAsync(id)
            ?? throw new KeyNotFoundException("Almoxarifado não encontrado.");
        return ToDto(entity);
    }

    public async Task<AlmoxarifadoDto> CreateAsync(CreateAlmoxarifadoDto dto)
    {
        if (await db.Almoxarifados.AnyAsync(a => a.Code == dto.Code.ToUpper()))
            throw new InvalidOperationException($"Já existe um almoxarifado com o código '{dto.Code}'.");

        var entity = Almoxarifado.Create(dto.Name, dto.Code);

        db.Almoxarifados.Add(entity);
        await db.SaveChangesAsync();
        return ToDto(entity);
    }

    public async Task AssignUserAsync(Guid almoxarifadoId, Guid userId)
    {
        _ = await db.Almoxarifados.FindAsync(almoxarifadoId)
            ?? throw new KeyNotFoundException("Almoxarifado não encontrado.");

        _ = await db.Users.FindAsync(userId)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        if (await db.UserAlmoxarifados.AnyAsync(ua => ua.UserId == userId && ua.AlmoxarifadoId == almoxarifadoId))
            throw new InvalidOperationException("Usuário já está vinculado a este almoxarifado.");

        db.UserAlmoxarifados.Add(UserAlmoxarifado.Create(userId, almoxarifadoId));
        await db.SaveChangesAsync();
    }

    public async Task RemoveUserAsync(Guid almoxarifadoId, Guid userId)
    {
        var link = await db.UserAlmoxarifados
            .FirstOrDefaultAsync(ua => ua.UserId == userId && ua.AlmoxarifadoId == almoxarifadoId)
            ?? throw new KeyNotFoundException("Vínculo não encontrado.");

        db.UserAlmoxarifados.Remove(link);
        await db.SaveChangesAsync();
    }

    public async Task<IEnumerable<AlmoxarifadoDto>> GetByUserAsync(Guid userId, string userRole)
    {
        if (userRole == UserRole.Admin.ToString())
        {
            var all = await db.Almoxarifados.Where(a => a.IsActive).OrderBy(a => a.Name).ToListAsync();
            return all.Select(ToDto);
        }

        var list = await db.UserAlmoxarifados
            .Where(ua => ua.UserId == userId)
            .Include(ua => ua.Almoxarifado)
            .Where(ua => ua.Almoxarifado.IsActive)
            .Select(ua => ua.Almoxarifado)
            .OrderBy(a => a.Name)
            .ToListAsync();
        return list.Select(ToDto);
    }

    private static AlmoxarifadoDto ToDto(Almoxarifado a)
        => new(a.Id, a.Name, a.Code, a.IsActive, a.CreatedAt);
}
