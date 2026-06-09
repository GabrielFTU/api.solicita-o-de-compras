using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Entities;

namespace PurchaseRequestApi.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<FuncaoDefinition> FuncaoDefinitions => Set<FuncaoDefinition>();
    public DbSet<Almoxarifado> Almoxarifados => Set<Almoxarifado>();
    public DbSet<UserAlmoxarifado> UserAlmoxarifados => Set<UserAlmoxarifado>();
    public DbSet<PurchaseRequest> PurchaseRequests => Set<PurchaseRequest>();
    public DbSet<PurchaseItem> PurchaseItems => Set<PurchaseItem>();
    public DbSet<PurchaseRequestAuditLog> AuditLogs => Set<PurchaseRequestAuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasSequence<int>("PurchaseRequestNumberSeq")
            .StartsAt(1)
            .IncrementsBy(1);

        modelBuilder.Entity<FuncaoDefinition>(e =>
        {
            e.HasKey(f => f.Id);
            e.HasIndex(f => f.Name).IsUnique();
            e.Property(f => f.Name).HasMaxLength(80).IsRequired();
            e.Property(f => f.PermissionsJson).HasColumnType("text").HasDefaultValue("[]");
            e.Ignore(f => f.Permissions);
        });

        modelBuilder.Entity<User>(e =>
        {
            e.HasKey(u => u.Id);
            e.HasIndex(u => u.Username).IsUnique();
            e.Property(u => u.Username).HasMaxLength(50).IsRequired();
            e.Property(u => u.Role).HasConversion<string>();

            e.HasOne(u => u.Funcao)
                .WithMany(f => f.Users)
                .HasForeignKey(u => u.FuncaoId)
                .OnDelete(DeleteBehavior.SetNull)
                .IsRequired(false);
        });

        modelBuilder.Entity<Almoxarifado>(e =>
        {
            e.HasKey(a => a.Id);
            e.HasIndex(a => a.Code).IsUnique();
            e.Property(a => a.Code).HasMaxLength(20);
            e.Property(a => a.Name).HasMaxLength(100);
        });

        modelBuilder.Entity<UserAlmoxarifado>(e =>
        {
            e.HasKey(ua => new { ua.UserId, ua.AlmoxarifadoId });

            e.HasOne(ua => ua.User)
                .WithMany(u => u.UserAlmoxarifados)
                .HasForeignKey(ua => ua.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(ua => ua.Almoxarifado)
                .WithMany(a => a.UserAlmoxarifados)
                .HasForeignKey(ua => ua.AlmoxarifadoId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PurchaseRequest>(e =>
        {
            e.HasKey(p => p.Id);

            e.Property(p => p.RequestNumber)
                .HasDefaultValueSql("nextval('\"PurchaseRequestNumberSeq\"')");

            e.HasIndex(p => p.RequestNumber).IsUnique();
            e.Property(p => p.Status).HasConversion<string>();

            e.HasOne(p => p.Almoxarifado)
                .WithMany(a => a.PurchaseRequests)
                .HasForeignKey(p => p.AlmoxarifadoId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(p => p.Requester)
                .WithMany(u => u.RequestsMade)
                .HasForeignKey(p => p.RequesterId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(p => p.Buyer)
                .WithMany(u => u.RequestsHandled)
                .HasForeignKey(p => p.BuyerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PurchaseItem>(e =>
        {
            e.HasKey(i => i.Id);
            e.Property(i => i.ProductName).HasMaxLength(255).IsRequired();
            e.Property(i => i.Quantity).HasColumnType("numeric(18,3)");
            e.Property(i => i.UnitOfMeasure).HasConversion<string>();

            e.HasOne(i => i.PurchaseRequest)
                .WithMany(p => p.Items)
                .HasForeignKey(i => i.PurchaseRequestId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PurchaseRequestAuditLog>(e =>
        {
            e.HasKey(a => a.Id);

            e.HasOne(a => a.PurchaseRequest)
                .WithMany(p => p.AuditLogs)
                .HasForeignKey(a => a.PurchaseRequestId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(a => a.ChangedByUser)
                .WithMany()
                .HasForeignKey(a => a.ChangedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
