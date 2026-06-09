using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Entities;
using PurchaseRequestApi.Enums;

namespace PurchaseRequestApi.Data;

public static class DatabaseSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<AppDbContext>>();

        var adminUsername = Environment.GetEnvironmentVariable("ADMIN_USERNAME") ?? "admin";
        var adminPassword = Environment.GetEnvironmentVariable("ADMIN_PASSWORD") ?? "admin";

        if (!await db.Users.AnyAsync(u => u.Username == adminUsername))
        {
            var admin = User.Create(
                name: "Administrador",
                username: adminUsername,
                passwordHash: BCrypt.Net.BCrypt.HashPassword(adminPassword),
                role: UserRole.Admin
            );

            db.Users.Add(admin);
            await db.SaveChangesAsync();
            logger.LogInformation("Usuário admin '{Username}' criado.", adminUsername);
        }

        if (!await db.Almoxarifados.AnyAsync())
        {
            var almoxCentral = Almoxarifado.Create("Almoxarifado Central", "ALM-01");
            var almoxFilial  = Almoxarifado.Create("Almoxarifado Filial",  "ALM-02");
            db.Almoxarifados.AddRange(almoxCentral, almoxFilial);
            await db.SaveChangesAsync();

            // Vincula o admin a todos os almoxarifados criados no seed
            var admin = await db.Users.FirstAsync(u => u.Username == "admin");
            db.Set<UserAlmoxarifado>().AddRange(
                UserAlmoxarifado.Create(admin.Id, almoxCentral.Id),
                UserAlmoxarifado.Create(admin.Id, almoxFilial.Id)
            );
            await db.SaveChangesAsync();
            logger.LogInformation("Almoxarifados padrão criados e vinculados ao admin.");
        }
    }
}
