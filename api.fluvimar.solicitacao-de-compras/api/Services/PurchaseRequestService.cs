using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Data;
using PurchaseRequestApi.DTOs.PurchaseRequest;
using PurchaseRequestApi.Entities;
using PurchaseRequestApi.Enums;
using PurchaseRequestApi.Helpers;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Services;

public class PurchaseRequestService(AppDbContext db) : IPurchaseRequestService
{
    public async Task<IEnumerable<PurchaseRequestDto>> GetAllAsync(Guid userId, string userRole)
    {
        var query = db.PurchaseRequests
            .Include(p => p.Almoxarifado)
            .Include(p => p.Requester)
            .Include(p => p.Buyer)
            .Include(p => p.Items)
            .AsQueryable();

        if (userRole == UserRole.Solicitante.ToString())
        {
            var almoxIds = await db.UserAlmoxarifados
                .Where(ua => ua.UserId == userId)
                .Select(ua => ua.AlmoxarifadoId)
                .ToListAsync();
            query = query.Where(p => almoxIds.Contains(p.AlmoxarifadoId));
        }

        var list = await query.OrderByDescending(p => p.CreatedAt).ToListAsync();
        return list.Select(ToDto);
    }

    public async Task<PurchaseRequestDto> GetByIdAsync(Guid id, Guid userId, string userRole)
    {
        var request = await FindAsync(id);
        if (userRole == UserRole.Solicitante.ToString())
        {
            var hasAccess = await db.UserAlmoxarifados
                .AnyAsync(ua => ua.UserId == userId && ua.AlmoxarifadoId == request.AlmoxarifadoId);
            if (!hasAccess)
                throw new UnauthorizedAccessException("Sem permissão para acessar esta solicitação.");
        }
        return ToDto(request);
    }

    public async Task<PurchaseRequestDto> CreateAsync(CreatePurchaseRequestDto dto, Guid requesterId, string requesterRole)
    {
        await ValidateAlmoxarifadoAccess(requesterId, dto.AlmoxarifadoId, requesterRole);

        if (!dto.Items.Any())
            throw new InvalidOperationException("A solicitação deve ter pelo menos um item.");

        var request = PurchaseRequest.Create(dto.AlmoxarifadoId, requesterId);
        db.PurchaseRequests.Add(request);

        foreach (var item in dto.Items)
            request.AddItem(item.ProductName, item.Quantity, item.UnitOfMeasure,
                item.OldSystemCode, item.NewSystemCode, item.Description);

        await db.SaveChangesAsync();

        await db.Entry(request).Reference(p => p.Almoxarifado).LoadAsync();
        await db.Entry(request).Reference(p => p.Requester).LoadAsync();

        return ToDto(request);
    }

    public async Task<PurchaseRequestDto> UpdateByRequesterAsync(Guid id, UpdateByRequesterDto dto, Guid userId)
    {
        var request = await FindAsync(id);

        if (request.RequesterId != userId)
            throw new UnauthorizedAccessException("Sem permissão para editar esta solicitação.");

        if (!request.CanBeEditedByRequester)
            throw new InvalidOperationException("Você só pode editar enquanto o status for 'Solicitado'.");

        if (!dto.Items.Any())
            throw new InvalidOperationException("A solicitação deve ter pelo menos um item.");

        var changes = ReconcileItems(request, dto.Items, includeBuyerFields: false);

        if (changes.Count == 0)
            throw new InvalidOperationException("Nenhum campo foi alterado.");

        db.AuditLogs.Add(BuildAuditLog(request.Id, userId, request.Requester.Name, dto.Justification, changes));
        await db.SaveChangesAsync();

        return ToDto(request);
    }

    public async Task<PurchaseRequestDto> UpdateByBuyerAsync(Guid id, UpdateByBuyerDto dto, Guid buyerId)
    {
        var request = await FindAsync(id);

        if (!request.CanBeEditedByBuyer)
            throw new InvalidOperationException("Esta solicitação já foi totalmente atendida e não pode ser alterada.");

        var buyer = await db.Users.FindAsync(buyerId)
            ?? throw new KeyNotFoundException("Comprador não encontrado.");

        var changes = new List<FieldChange>();

        if (dto.BuyerId.HasValue)
        {
            var newBuyer = dto.BuyerId.Value == buyerId
                ? buyer
                : await db.Users.FindAsync(dto.BuyerId.Value)
                    ?? throw new KeyNotFoundException("Comprador informado não encontrado.");

            if (newBuyer.Role != UserRole.Comprador && newBuyer.Role != UserRole.Admin)
                throw new InvalidOperationException("Usuário selecionado não possui perfil de Comprador.");

            var change = request.AssignBuyer(newBuyer.Id, request.Buyer?.Name, newBuyer.Name);
            if (change is not null) changes.Add(change);
        }
        else if (request.BuyerId is null)
        {
            var change = request.AssignBuyer(buyerId, null, buyer.Name);
            if (change is not null) changes.Add(change);
        }

        if (dto.Items is not null)
        {
            if (!dto.Items.Any())
                throw new InvalidOperationException("A solicitação deve ter pelo menos um item.");

            changes.AddRange(ReconcileItems(request, dto.Items, includeBuyerFields: true));
        }

        if (dto.Status is not null)
        {
            if (!Enum.TryParse<PurchaseStatus>(dto.Status, out var newStatus))
                throw new InvalidOperationException($"Status '{dto.Status}' inválido.");

            changes.Add(request.ChangeStatus(newStatus));
        }

        if (changes.Count == 0)
            throw new InvalidOperationException("Nenhum campo foi alterado.");

        db.AuditLogs.Add(BuildAuditLog(request.Id, buyerId, buyer.Name, dto.Justification, changes));
        await db.SaveChangesAsync();

        await db.Entry(request).Reference(p => p.Buyer).LoadAsync();
        return ToDto(request);
    }

    public async Task DeleteAsync(Guid id, Guid userId)
    {
        var request = await db.PurchaseRequests.FindAsync(id)
            ?? throw new KeyNotFoundException("Solicitação não encontrada.");

        if (request.RequesterId != userId)
            throw new UnauthorizedAccessException("Sem permissão para excluir esta solicitação.");

        if (request.Status != PurchaseStatus.Solicitado)
            throw new InvalidOperationException("Somente solicitações em fase 'Solicitado' podem ser excluídas.");

        db.PurchaseRequests.Remove(request);
        await db.SaveChangesAsync();
    }

    public async Task<IEnumerable<AuditLogDto>> GetAuditLogsAsync(Guid id, Guid userId, string userRole)
    {
        var request = await FindAsync(id);
        if (userRole == UserRole.Solicitante.ToString())
        {
            var hasAccess = await db.UserAlmoxarifados
                .AnyAsync(ua => ua.UserId == userId && ua.AlmoxarifadoId == request.AlmoxarifadoId);
            if (!hasAccess)
                throw new UnauthorizedAccessException("Sem permissão para acessar esta solicitação.");
        }

        var logs = await db.AuditLogs
            .Where(a => a.PurchaseRequestId == id)
            .OrderByDescending(a => a.ChangedAt)
            .ToListAsync();

        return logs.Select(l => new AuditLogDto(
            Id: l.Id,
            ChangedByName: l.ChangedByName,
            Justification: l.Justification,
            Changes: JsonSerializer.Deserialize<IEnumerable<FieldChangeDto>>(l.ChangesJson) ?? [],
            ChangedAt: l.ChangedAt
        ));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private static List<FieldChange> ReconcileItems(
        PurchaseRequest request,
        IEnumerable<PurchaseItemInputDto> dtoItems,
        bool includeBuyerFields)
    {
        var changes = new List<FieldChange>();
        var incoming = dtoItems.ToList();
        var incomingIds = incoming
            .Where(i => i.Id.HasValue)
            .Select(i => i.Id!.Value)
            .ToHashSet();

        // Remove itens que não estão mais na lista
        foreach (var existing in request.Items.Where(i => !incomingIds.Contains(i.Id)).ToList())
            changes.Add(request.RemoveItem(existing.Id));

        // Adiciona novos ou atualiza existentes
        foreach (var dto in incoming)
        {
            if (dto.Id.HasValue)
            {
                var item = request.GetItem(dto.Id.Value);
                var prefix = $"[{item.ProductName}] ";

                var itemChanges = new List<FieldChange?> {
                    item.SetProductName(dto.ProductName),
                    item.SetOldSystemCode(dto.OldSystemCode),
                    item.SetNewSystemCode(dto.NewSystemCode),
                    item.SetDescription(dto.Description),
                    item.SetQuantity(dto.Quantity),
                    item.SetUnitOfMeasure(dto.UnitOfMeasure)
                };

                if (includeBuyerFields)
                {
                    itemChanges.Add(item.SetSupplier(dto.Supplier));
                    itemChanges.Add(item.SetOrderNumber(dto.OrderNumber));
                }

                changes.AddRange(itemChanges
                    .OfType<FieldChange>()
                    .Select(c => c with { Field = prefix + c.Field }));
            }
            else
            {
                var newItem = request.AddItem(dto.ProductName, dto.Quantity, dto.UnitOfMeasure,
                    dto.OldSystemCode, dto.NewSystemCode, dto.Description);

                if (includeBuyerFields)
                {
                    newItem.SetSupplier(dto.Supplier);
                    newItem.SetOrderNumber(dto.OrderNumber);
                }

                changes.Add(new FieldChange("Item adicionado", null, newItem.ProductName));
            }
        }

        return changes;
    }

    private async Task<PurchaseRequest> FindAsync(Guid id) =>
        await db.PurchaseRequests
            .Include(p => p.Almoxarifado)
            .Include(p => p.Requester)
            .Include(p => p.Buyer)
            .Include(p => p.Items)
            .FirstOrDefaultAsync(p => p.Id == id)
        ?? throw new KeyNotFoundException("Solicitação não encontrada.");

    private async Task ValidateAlmoxarifadoAccess(Guid userId, Guid almoxarifadoId, string userRole)
    {
        if (userRole == UserRole.Admin.ToString()) return;

        var hasAccess = await db.UserAlmoxarifados
            .AnyAsync(ua => ua.UserId == userId && ua.AlmoxarifadoId == almoxarifadoId);

        if (!hasAccess)
            throw new UnauthorizedAccessException("Você não tem acesso a este almoxarifado.");
    }

    private static PurchaseRequestAuditLog BuildAuditLog(
        Guid requestId, Guid userId, string userName, string justification, List<FieldChange> changes)
        => PurchaseRequestAuditLog.Create(
            purchaseRequestId: requestId,
            changedByUserId: userId,
            changedByName: userName,
            justification: justification,
            changesJson: JsonSerializer.Serialize(changes)
        );

    private static PurchaseRequestDto ToDto(PurchaseRequest p) => new(
        Id: p.Id,
        RequestNumber: p.RequestNumber.ToString("D4"),
        AlmoxarifadoName: p.Almoxarifado?.Name ?? string.Empty,
        AlmoxarifadoCode: p.Almoxarifado?.Code ?? string.Empty,
        RequesterName: p.Requester?.Name ?? string.Empty,
        BuyerName: p.Buyer?.Name,
        Status: p.Status.ToString(),
        NextAllowedStatuses: StatusTransitions.AllowedNext(p.Status),
        CreatedAt: p.CreatedAt,
        UpdatedAt: p.UpdatedAt,
        Items: p.Items.Select(i => new PurchaseItemDto(
            Id: i.Id,
            OldSystemCode: i.OldSystemCode,
            NewSystemCode: i.NewSystemCode,
            ProductName: i.ProductName,
            Description: i.Description,
            Quantity: i.Quantity,
            UnitOfMeasure: i.UnitOfMeasure.ToString(),
            Supplier: i.Supplier,
            OrderNumber: i.OrderNumber
        ))
    );
}
