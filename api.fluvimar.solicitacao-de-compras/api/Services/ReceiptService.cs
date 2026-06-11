using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Data;
using PurchaseRequestApi.DTOs.PurchaseRequest;
using PurchaseRequestApi.DTOs.Receipt;
using PurchaseRequestApi.Entities;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Services;

public class ReceiptService(AppDbContext db) : IReceiptService
{
    public async Task<PagedResult<ReceiptDto>> GetAllAsync(int page, int pageSize)
    {
        if (page < 1) page = 1;
        if (pageSize < 1 || pageSize > 200) pageSize = 50;

        var query = db.Receipts
            .Include(r => r.IssuedBy)
            .OrderByDescending(r => r.ReceiptNumber)
            .AsQueryable();

        var totalCount = await query.CountAsync();
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PagedResult<ReceiptDto>(
            Items: items.Select(ToDto),
            TotalCount: totalCount,
            Page: page,
            PageSize: pageSize,
            TotalPages: (int)Math.Ceiling(totalCount / (double)pageSize)
        );
    }

    public async Task<ReceiptDto> GetByIdAsync(Guid id)
    {
        var receipt = await FindAsync(id);
        return ToDto(receipt);
    }

    public async Task<ReceiptDto> CreateAsync(CreateReceiptDto dto, Guid userId)
    {
        var user = await db.Users.FindAsync(userId)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        var receipt = Receipt.Create(
            dto.EmitterName, dto.DocumentType, dto.Document,
            dto.Amount, dto.AmountInWords, dto.ReferringTo,
            dto.IssuedAt.ToUniversalTime(), userId, user.Name);

        db.Receipts.Add(receipt);

        db.ReceiptAuditLogs.Add(ReceiptAuditLog.Create(
            receipt.Id, userId, user.Name, "CREATE"));

        await db.SaveChangesAsync();
        await db.Entry(receipt).Reference(r => r.IssuedBy).LoadAsync();
        return ToDto(receipt);
    }

    public async Task<ReceiptDto> UpdateAsync(Guid id, UpdateReceiptDto dto, Guid userId)
    {
        var receipt = await FindAsync(id);
        var user    = await db.Users.FindAsync(userId)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        var changes = receipt.Update(
            dto.EmitterName, dto.DocumentType, dto.Document,
            dto.Amount, dto.AmountInWords, dto.ReferringTo,
            dto.IssuedAt.ToUniversalTime());

        if (changes.Count == 0)
            throw new InvalidOperationException("Nenhuma alteração detectada.");

        db.ReceiptAuditLogs.Add(ReceiptAuditLog.Create(
            receipt.Id, userId, user.Name, "UPDATE",
            JsonSerializer.Serialize(changes)));

        await db.SaveChangesAsync();
        return ToDto(receipt);
    }

    public async Task DeleteAsync(Guid id, Guid userId)
    {
        var receipt = await db.Receipts.FindAsync(id)
            ?? throw new KeyNotFoundException("Recibo não encontrado.");

        var user = await db.Users.FindAsync(userId)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        db.ReceiptAuditLogs.Add(ReceiptAuditLog.Create(
            receipt.Id, userId, user.Name, "DELETE"));

        db.Receipts.Remove(receipt);
        await db.SaveChangesAsync();
    }

    public async Task LogPrintAsync(Guid id, Guid userId)
    {
        var receipt = await db.Receipts.FindAsync(id)
            ?? throw new KeyNotFoundException("Recibo não encontrado.");

        var user = await db.Users.FindAsync(userId)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        db.ReceiptAuditLogs.Add(ReceiptAuditLog.Create(
            receipt.Id, userId, user.Name, "PRINT"));

        await db.SaveChangesAsync();
    }

    public async Task<IEnumerable<ReceiptAuditLogDto>> GetAuditLogsAsync(Guid id)
    {
        if (!await db.Receipts.AnyAsync(r => r.Id == id))
            throw new KeyNotFoundException("Recibo não encontrado.");

        var logs = await db.ReceiptAuditLogs
            .Where(l => l.ReceiptId == id)
            .OrderByDescending(l => l.OccurredAt)
            .ToListAsync();

        return logs.Select(l => new ReceiptAuditLogDto(
            Id: l.Id,
            Action: l.Action,
            ActionByName: l.ActionByName,
            Changes: JsonSerializer.Deserialize<IEnumerable<FieldChangeDto>>(l.ChangesJson) ?? [],
            OccurredAt: l.OccurredAt
        ));
    }

    private async Task<Receipt> FindAsync(Guid id) =>
        await db.Receipts
            .Include(r => r.IssuedBy)
            .FirstOrDefaultAsync(r => r.Id == id)
        ?? throw new KeyNotFoundException("Recibo não encontrado.");

    private static ReceiptDto ToDto(Receipt r) => new(
        Id:           r.Id,
        ReceiptNumber: r.ReceiptNumber,
        EmitterName:  r.EmitterName,
        DocumentType: r.DocumentType,
        Document:     r.Document,
        Amount:       r.Amount,
        AmountInWords: r.AmountInWords,
        ReferringTo:  r.ReferringTo,
        IssuedAt:     r.IssuedAt,
        IssuedByName: r.IssuedByName,
        CreatedAt:    r.CreatedAt,
        UpdatedAt:    r.UpdatedAt
    );
}
