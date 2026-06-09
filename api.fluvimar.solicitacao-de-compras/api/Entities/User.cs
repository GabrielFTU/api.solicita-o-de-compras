using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Enums;

namespace PurchaseRequestApi.Entities;

public sealed class User
{
    private User() { }

    public Guid Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Username { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public UserRole Role { get; private set; }
    public bool IsActive { get; private set; }
    public DateTime CreatedAt { get; private set; }

    public Guid? FuncaoId { get; private set; }
    public FuncaoDefinition? Funcao { get; private set; }

    private List<PurchaseRequest> _requestsMade = [];
    [BackingField(nameof(_requestsMade))]
    public IReadOnlyCollection<PurchaseRequest> RequestsMade => _requestsMade;

    private List<PurchaseRequest> _requestsHandled = [];
    [BackingField(nameof(_requestsHandled))]
    public IReadOnlyCollection<PurchaseRequest> RequestsHandled => _requestsHandled;

    private List<UserAlmoxarifado> _userAlmoxarifados = [];
    [BackingField(nameof(_userAlmoxarifados))]
    public IReadOnlyCollection<UserAlmoxarifado> UserAlmoxarifados => _userAlmoxarifados;

    public static User Create(string name, string username, string passwordHash, UserRole role = UserRole.Solicitante)
        => new()
        {
            Id = Guid.NewGuid(),
            Name = name.Trim(),
            Username = username.Trim().ToLower(),
            PasswordHash = passwordHash,
            Role = role,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

    public void UpdatePassword(string passwordHash) => PasswordHash = passwordHash;

    public void UpdateRole(UserRole role) => Role = role;

    public void SetFuncao(Guid? funcaoId, UserRole role)
    {
        FuncaoId = funcaoId;
        Role = role;
    }

    public void Update(string name, Guid? funcaoId, UserRole role)
    {
        Name = name.Trim();
        FuncaoId = funcaoId;
        Role = role;
    }

    public void Deactivate() => IsActive = false;

    public void Activate() => IsActive = true;
}
