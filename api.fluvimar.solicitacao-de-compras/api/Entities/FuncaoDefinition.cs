using Microsoft.EntityFrameworkCore;

namespace PurchaseRequestApi.Entities;

public sealed class FuncaoDefinition
{
    private FuncaoDefinition() { }

    public Guid Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string PermissionsJson { get; private set; } = "[]";
    public DateTime CreatedAt { get; private set; }

    private List<User> _users = [];
    [BackingField(nameof(_users))]
    public IReadOnlyCollection<User> Users => _users;

    public IReadOnlyList<string> Permissions =>
        System.Text.Json.JsonSerializer.Deserialize<List<string>>(PermissionsJson) ?? [];

    public static FuncaoDefinition Create(string name, IEnumerable<string> permissions)
        => new()
        {
            Id = Guid.NewGuid(),
            Name = name.Trim(),
            PermissionsJson = System.Text.Json.JsonSerializer.Serialize(permissions.ToList()),
            CreatedAt = DateTime.UtcNow
        };

    public void Update(string name, IEnumerable<string> permissions)
    {
        Name = name.Trim();
        PermissionsJson = System.Text.Json.JsonSerializer.Serialize(permissions.ToList());
    }
}
