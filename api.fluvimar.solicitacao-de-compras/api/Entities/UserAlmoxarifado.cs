namespace PurchaseRequestApi.Entities;

public sealed class UserAlmoxarifado
{
    private UserAlmoxarifado() { }

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;

    public Guid AlmoxarifadoId { get; private set; }
    public Almoxarifado Almoxarifado { get; private set; } = null!;

    public DateTime AssignedAt { get; private set; }

    public static UserAlmoxarifado Create(Guid userId, Guid almoxarifadoId)
        => new()
        {
            UserId = userId,
            AlmoxarifadoId = almoxarifadoId,
            AssignedAt = DateTime.UtcNow
        };
}
