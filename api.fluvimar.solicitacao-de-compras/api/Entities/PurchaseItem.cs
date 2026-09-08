using PurchaseRequestApi.Enums;
using PurchaseRequestApi.Helpers;

namespace PurchaseRequestApi.Entities;

public sealed class PurchaseItem
{
    private PurchaseItem() { }

    public Guid Id { get; private set; }
    public Guid PurchaseRequestId { get; private set; }
    public PurchaseRequest PurchaseRequest { get; private set; } = null!;

    public string? OldSystemCode { get; private set; }
    public string? NewSystemCode { get; private set; }
    public string ProductName { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public decimal Quantity { get; private set; }
    public UnitOfMeasure UnitOfMeasure { get; private set; }
    public string? Supplier { get; private set; }
    public string? OrderNumber { get; private set; }

    // Sem isto o Postgres/EF não garante a ordem dos itens ao recarregar a
    // solicitação — a lista podia vir embaralhada entre um load e outro,
    // fazendo parecer que quantidades de itens diferentes tinham "trocado".
    public int Position { get; private set; }

    internal static PurchaseItem Create(
        Guid purchaseRequestId,
        string productName,
        decimal quantity,
        UnitOfMeasure unitOfMeasure,
        int position,
        string? oldSystemCode = null,
        string? newSystemCode = null,
        string? description = null)
        => new()
        {
            Id = Guid.NewGuid(),
            PurchaseRequestId = purchaseRequestId,
            ProductName = productName.Trim(),
            Quantity = quantity,
            UnitOfMeasure = unitOfMeasure,
            Position = position,
            OldSystemCode = oldSystemCode?.Trim(),
            NewSystemCode = newSystemCode?.Trim(),
            Description = description?.Trim()
        };

    public FieldChange? SetOldSystemCode(string? value)
        => ApplyChange("Cód. Sistema Antigo", OldSystemCode, value?.Trim(), v => OldSystemCode = v);

    public FieldChange? SetNewSystemCode(string? value)
        => ApplyChange("Cód. Sistema Novo", NewSystemCode, value?.Trim(), v => NewSystemCode = v);

    public FieldChange? SetProductName(string value)
        => ApplyChange("Nome do Produto", ProductName, value.Trim(), v => ProductName = v!);

    public FieldChange? SetDescription(string? value)
        => ApplyChange("Descrição", Description, value?.Trim(), v => Description = v);

    public FieldChange? SetQuantity(decimal value)
    {
        if (value == Quantity) return null;
        var change = new FieldChange("Quantidade", Quantity.ToString("G"), value.ToString("G"));
        Quantity = value;
        return change;
    }

    public FieldChange? SetUnitOfMeasure(UnitOfMeasure value)
    {
        if (value == UnitOfMeasure) return null;
        var change = new FieldChange("Un. de Medida", UnitOfMeasure.ToString(), value.ToString());
        UnitOfMeasure = value;
        return change;
    }

    public FieldChange? SetSupplier(string? value)
        => ApplyChange("Fornecedor", Supplier, value?.Trim(), v => Supplier = v);

    public FieldChange? SetOrderNumber(string? value)
        => ApplyChange("Nº Pedido", OrderNumber, value?.Trim(), v => OrderNumber = v);

    private FieldChange? ApplyChange(string label, string? oldValue, string? newValue, Action<string?> setter)
    {
        if (oldValue == newValue) return null;
        setter(newValue);
        return new FieldChange(label, oldValue, newValue);
    }
}
