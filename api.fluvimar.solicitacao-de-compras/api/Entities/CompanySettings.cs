namespace PurchaseRequestApi.Entities;

public sealed class CompanySettings
{
    private CompanySettings() { }

    public Guid Id { get; private set; }
    public string CompanyName { get; private set; } = string.Empty;
    public string Cnpj { get; private set; } = string.Empty;
    public string Cep { get; private set; } = string.Empty;
    public string Address { get; private set; } = string.Empty;
    public string Number { get; private set; } = string.Empty;
    public string Neighborhood { get; private set; } = string.Empty;
    public string City { get; private set; } = string.Empty;
    public string State { get; private set; } = string.Empty;
    public DateTime UpdatedAt { get; private set; }

    public static CompanySettings CreateDefault() => new()
    {
        Id           = Guid.NewGuid(),
        CompanyName  = string.Empty,
        Cnpj         = string.Empty,
        Cep          = string.Empty,
        Address      = string.Empty,
        Number       = string.Empty,
        Neighborhood = string.Empty,
        City         = string.Empty,
        State        = string.Empty,
        UpdatedAt    = DateTime.UtcNow
    };

    public void Update(
        string companyName, string cnpj, string cep, string address,
        string number, string neighborhood, string city, string state)
    {
        CompanyName  = companyName.Trim();
        Cnpj         = cnpj.Trim();
        Cep          = cep.Trim();
        Address      = address.Trim();
        Number       = number.Trim();
        Neighborhood = neighborhood.Trim();
        City         = city.Trim();
        State        = state.Trim().ToUpperInvariant();
        UpdatedAt    = DateTime.UtcNow;
    }
}
