using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Enums;
using PurchaseRequestApi.Helpers;

namespace PurchaseRequestApi.Entities;

public sealed class PurchaseRequest
{
    private PurchaseRequest() { }

    public Guid Id { get; private set; }
    public int RequestNumber { get; private set; }

    public Guid AlmoxarifadoId { get; private set; }
    public Almoxarifado Almoxarifado { get; private set; } = null!;

    public Guid RequesterId { get; private set; }
    public User Requester { get; private set; } = null!;
    public string RequesterName { get; private set; } = string.Empty;

    public Guid? BuyerId { get; private set; }
    public User? Buyer { get; private set; }

    public string Supplier { get; private set; } = string.Empty;
    public string? Description { get; private set; }

    public PurchaseStatus Status { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    public DateTime? FirstOpenedAt { get; private set; }
    public string? FirstOpenedByName { get; private set; }

    private List<PurchaseItem> _items = [];
    [BackingField(nameof(_items))]
    public IReadOnlyCollection<PurchaseItem> Items => _items;

    private List<PurchaseRequestAuditLog> _auditLogs = [];
    [BackingField(nameof(_auditLogs))]
    public IReadOnlyCollection<PurchaseRequestAuditLog> AuditLogs => _auditLogs;

    public bool CanBeEditedByRequester => Status == PurchaseStatus.Solicitado;
    public bool CanBeEditedByBuyer => Status is PurchaseStatus.Solicitado or PurchaseStatus.EmCotacao;
    public bool CanChangeStatus => Status is not (PurchaseStatus.TotalmenteAtendido or PurchaseStatus.Recusado);
    public bool CanBeRecused => Status is not (PurchaseStatus.TotalmenteAtendido or PurchaseStatus.Recusado);

    // ── Factory ──────────────────────────────────────────────────────────────
    public static PurchaseRequest Create(
        Guid almoxarifadoId, Guid requesterId, string requesterName, string supplier, string? description = null)
        => new()
        {
            Id = Guid.NewGuid(),
            AlmoxarifadoId = almoxarifadoId,
            RequesterId = requesterId,
            RequesterName = requesterName,
            Supplier = supplier,
            Description = description?.Trim(),
            Status = PurchaseStatus.Solicitado,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

    public FieldChange? SetSupplier(string newSupplier)
    {
        if (Supplier == newSupplier) return null;
        var change = new FieldChange("Fornecedor", Supplier, newSupplier);
        Supplier = newSupplier;
        Touch();
        return change;
    }

    public FieldChange? SetDescription(string? newDescription)
    {
        var trimmed = newDescription?.Trim();
        if (Description == trimmed) return null;
        var change = new FieldChange("Descrição", Description, trimmed);
        Description = trimmed;
        Touch();
        return change;
    }

    public FieldChange Recusar()
    {
        if (!CanBeRecused)
            throw new InvalidOperationException("Esta solicitação não pode ser recusada no status atual.");

        var change = new FieldChange("Status", Status.ToString(), PurchaseStatus.Recusado.ToString());
        Status = PurchaseStatus.Recusado;
        Touch();
        return change;
    }

    // ── Gerenciamento de itens ────────────────────────────────────────────────
    public PurchaseItem AddItem(
        string productName,
        decimal quantity,
        UnitOfMeasure unitOfMeasure,
        string? oldSystemCode = null,
        string? newSystemCode = null,
        string? description = null)
    {
        var position = _items.Count == 0 ? 0 : _items.Max(i => i.Position) + 1;
        var item = PurchaseItem.Create(Id, productName, quantity, unitOfMeasure, position,
            oldSystemCode, newSystemCode, description);
        _items.Add(item);
        Touch();
        return item;
    }

    public FieldChange RemoveItem(Guid itemId)
    {
        var item = GetItem(itemId);
        _items.Remove(item);
        Touch();
        return new FieldChange("Item removido", item.ProductName, null);
    }

    public PurchaseItem GetItem(Guid itemId) =>
        _items.FirstOrDefault(i => i.Id == itemId)
        ?? throw new KeyNotFoundException("Item não encontrado nesta solicitação.");

    // ── Métodos do Comprador ──────────────────────────────────────────────────
    public FieldChange? AssignBuyer(Guid? newBuyerId, string? oldBuyerName, string? newBuyerName)
    {
        if (BuyerId == newBuyerId) return null;
        var change = new FieldChange("Comprador", oldBuyerName, newBuyerName);
        BuyerId = newBuyerId;
        Touch();
        return change;
    }

    public FieldChange ChangeStatus(PurchaseStatus newStatus)
    {
        if (!StatusTransitions.IsValid(Status, newStatus))
            throw new InvalidOperationException(
                $"Transição de '{Status}' para '{newStatus}' não é permitida. " +
                $"Próximos válidos: {string.Join(", ", StatusTransitions.AllowedNext(Status))}.");

        var change = new FieldChange("Status", Status.ToString(), newStatus.ToString());
        Status = newStatus;
        Touch();
        return change;
    }

    private void Touch() => UpdatedAt = DateTime.UtcNow;
}
