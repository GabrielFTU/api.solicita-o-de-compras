using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Data;
using PurchaseRequestApi.DTOs.NfeRequest;
using PurchaseRequestApi.DTOs.PurchaseRequest;
using PurchaseRequestApi.Entities;
using PurchaseRequestApi.Enums;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Services;

public class NfeRequestService(AppDbContext db) : INfeRequestService
{
    public async Task<PagedResult<NfeRequestDto>> GetAllAsync(bool canSeeAll, string? status, int page, int pageSize)
    {
        if (page < 1) page = 1;
        if (pageSize < 1 || pageSize > 200) pageSize = 50;

        var query = db.NfeRequests.AsQueryable();

        if (!canSeeAll)
        {
            query = query.Where(n => n.Status == NfeStatus.Lancado);
        }
        else if (!string.IsNullOrWhiteSpace(status))
        {
            if (!Enum.TryParse<NfeStatus>(status, true, out var parsedStatus))
                throw new ArgumentException($"Status '{status}' inválido.");
            query = query.Where(n => n.Status == parsedStatus);
        }

        query = query.OrderByDescending(n => n.NfeRequestNumber);

        var totalCount = await query.CountAsync();
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PagedResult<NfeRequestDto>(
            Items: items.Select(ToDto),
            TotalCount: totalCount,
            Page: page,
            PageSize: pageSize,
            TotalPages: (int)Math.Ceiling(totalCount / (double)pageSize)
        );
    }

    public async Task<NfeRequestDto> GetByIdAsync(Guid id, bool canSeeAll)
    {
        var nfeRequest = await FindAsync(id);
        if (!canSeeAll && nfeRequest.Status != NfeStatus.Lancado)
            throw new UnauthorizedAccessException("Você não tem permissão para visualizar esta solicitação.");
        return ToDto(nfeRequest);
    }

    public async Task<NfeRequestDto> CreateAsync(CreateNfeRequestDto dto, Guid userId)
    {
        var user = await db.Users.FindAsync(userId)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        var (tipoLancamento, prioridade) = ParseTipoEPrioridade(dto.TipoLancamento, dto.Prioridade);
        ValidateNfeNumero(tipoLancamento, dto.NfeNumero);

        string? purchaseRequestNumber = null;
        if (dto.PurchaseRequestId.HasValue)
        {
            var purchaseRequest = await db.PurchaseRequests.FindAsync(dto.PurchaseRequestId.Value)
                ?? throw new KeyNotFoundException("Solicitação de compra não encontrada.");
            purchaseRequestNumber = purchaseRequest.RequestNumber.ToString("D4");
        }

        var nfeRequest = NfeRequest.Create(
            tipoLancamento, dto.NfeNumero, dto.Fornecedor, prioridade,
            dto.PurchaseRequestId, purchaseRequestNumber, userId, user.Name);

        db.NfeRequests.Add(nfeRequest);
        db.NfeRequestAuditLogs.Add(NfeRequestAuditLog.Create(
            nfeRequest.Id, userId, user.Name, "CREATE"));

        await db.SaveChangesAsync();
        return ToDto(nfeRequest);
    }

    public async Task<NfeRequestDto> UpdateAsync(Guid id, UpdateNfeRequestDto dto, Guid userId)
    {
        var nfeRequest = await FindAsync(id);
        var user = await db.Users.FindAsync(userId)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        var (tipoLancamento, prioridade) = ParseTipoEPrioridade(dto.TipoLancamento, dto.Prioridade);
        ValidateNfeNumero(tipoLancamento, dto.NfeNumero);

        string? purchaseRequestNumber = null;
        if (dto.PurchaseRequestId.HasValue)
        {
            var purchaseRequest = await db.PurchaseRequests.FindAsync(dto.PurchaseRequestId.Value)
                ?? throw new KeyNotFoundException("Solicitação de compra não encontrada.");
            purchaseRequestNumber = purchaseRequest.RequestNumber.ToString("D4");
        }

        var changes = nfeRequest.Update(
            tipoLancamento, dto.NfeNumero, dto.Fornecedor, prioridade,
            dto.PurchaseRequestId, purchaseRequestNumber);

        if (changes.Count == 0)
            throw new InvalidOperationException("Nenhuma alteração detectada.");

        db.NfeRequestAuditLogs.Add(NfeRequestAuditLog.Create(
            nfeRequest.Id, userId, user.Name, "UPDATE",
            JsonSerializer.Serialize(changes)));

        await db.SaveChangesAsync();
        return ToDto(nfeRequest);
    }

    public async Task DeleteAsync(Guid id, Guid userId)
    {
        var nfeRequest = await FindAsync(id);
        if (nfeRequest.Status != NfeStatus.Pendente && nfeRequest.Status != NfeStatus.Recusado)
            throw new InvalidOperationException("Só é possível excluir solicitações pendentes ou recusadas.");

        var user = await db.Users.FindAsync(userId)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        db.NfeRequestAuditLogs.Add(NfeRequestAuditLog.Create(
            nfeRequest.Id, userId, user.Name, "DELETE"));

        db.NfeRequests.Remove(nfeRequest);
        await db.SaveChangesAsync();
    }

    public async Task<NfeRequestDto> LancarAsync(Guid id, Guid userId)
    {
        var nfeRequest = await FindAsync(id);
        var user = await db.Users.FindAsync(userId)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        var change = nfeRequest.Lancar(userId, user.Name);

        db.NfeRequestAuditLogs.Add(NfeRequestAuditLog.Create(
            nfeRequest.Id, userId, user.Name, "LANCAR",
            JsonSerializer.Serialize(new[] { change })));

        await db.SaveChangesAsync();
        return ToDto(nfeRequest);
    }

    public async Task<NfeRequestDto> RecusarAsync(Guid id, RecusarNfeDto dto, Guid userId)
    {
        var nfeRequest = await FindAsync(id);
        var user = await db.Users.FindAsync(userId)
            ?? throw new KeyNotFoundException("Usuário não encontrado.");

        var changes = nfeRequest.Recusar(userId, user.Name, dto.Justificativa);

        db.NfeRequestAuditLogs.Add(NfeRequestAuditLog.Create(
            nfeRequest.Id, userId, user.Name, "RECUSAR",
            JsonSerializer.Serialize(changes)));

        await db.SaveChangesAsync();
        return ToDto(nfeRequest);
    }

    public async Task<IEnumerable<NfeRequestAuditLogDto>> GetAuditLogsAsync(Guid id)
    {
        if (!await db.NfeRequests.AnyAsync(n => n.Id == id))
            throw new KeyNotFoundException("Solicitação de NFE não encontrada.");

        var logs = await db.NfeRequestAuditLogs
            .Where(l => l.NfeRequestId == id)
            .OrderByDescending(l => l.OccurredAt)
            .ToListAsync();

        return logs.Select(l => new NfeRequestAuditLogDto(
            Id: l.Id,
            Action: l.Action,
            ActionByName: l.ActionByName,
            Changes: JsonSerializer.Deserialize<IEnumerable<FieldChangeDto>>(l.ChangesJson) ?? [],
            OccurredAt: l.OccurredAt
        ));
    }

    private async Task<NfeRequest> FindAsync(Guid id) =>
        await db.NfeRequests.FirstOrDefaultAsync(n => n.Id == id)
        ?? throw new KeyNotFoundException("Solicitação de NFE não encontrada.");

    private static (NfeTipoLancamento, NfePriority) ParseTipoEPrioridade(string tipoLancamento, string prioridade)
    {
        if (!Enum.TryParse<NfeTipoLancamento>(tipoLancamento, true, out var tipo))
            throw new ArgumentException($"Tipo de lançamento '{tipoLancamento}' inválido.");
        if (!Enum.TryParse<NfePriority>(prioridade, true, out var prio))
            throw new ArgumentException($"Prioridade '{prioridade}' inválida.");
        return (tipo, prio);
    }

    private static void ValidateNfeNumero(NfeTipoLancamento tipo, string? nfeNumero)
    {
        if (tipo == NfeTipoLancamento.Nfe && string.IsNullOrWhiteSpace(nfeNumero))
            throw new ArgumentException("Número da NFE é obrigatório para lançamentos do tipo NFE.");
    }

    private static NfeRequestDto ToDto(NfeRequest n) => new(
        Id:                    n.Id,
        NfeRequestNumber:      n.NfeRequestNumber,
        TipoLancamento:        n.TipoLancamento.ToString(),
        NfeNumero:             n.NfeNumero,
        Fornecedor:            n.Fornecedor,
        Prioridade:            n.Prioridade.ToString(),
        PurchaseRequestId:     n.PurchaseRequestId,
        PurchaseRequestNumber: n.PurchaseRequestNumber,
        Status:                n.Status.ToString(),
        JustificativaRecusa:   n.JustificativaRecusa,
        RequestedByName:       n.RequestedByName,
        CreatedAt:             n.CreatedAt,
        ProcessedByName:       n.ProcessedByName,
        ProcessedAt:           n.ProcessedAt,
        UpdatedAt:             n.UpdatedAt
    );
}
