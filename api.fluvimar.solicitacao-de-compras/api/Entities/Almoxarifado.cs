using Microsoft.EntityFrameworkCore;

namespace PurchaseRequestApi.Entities;

public sealed class Almoxarifado
{
    private Almoxarifado() { }

    public Guid Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Code { get; private set; } = string.Empty;
    public bool IsActive { get; private set; }
    public DateTime CreatedAt { get; private set; }

    private List<UserAlmoxarifado> _userAlmoxarifados = [];
    [BackingField(nameof(_userAlmoxarifados))]
    public IReadOnlyCollection<UserAlmoxarifado> UserAlmoxarifados => _userAlmoxarifados;

    private List<PurchaseRequest> _purchaseRequests = [];
    [BackingField(nameof(_purchaseRequests))]
    public IReadOnlyCollection<PurchaseRequest> PurchaseRequests => _purchaseRequests;

    public static Almoxarifado Create(string name, string code)
        => new()
        {
            Id = Guid.NewGuid(),
            Name = name.Trim(),
            Code = code.Trim().ToUpper(),
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

    public void Deactivate() => IsActive = false;

    public void Activate() => IsActive = true;
}
