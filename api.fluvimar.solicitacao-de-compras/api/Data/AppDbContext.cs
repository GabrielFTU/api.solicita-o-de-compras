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
    public DbSet<Receipt> Receipts => Set<Receipt>();
    public DbSet<CompanySettings> CompanySettings => Set<CompanySettings>();
    public DbSet<ReceiptAuditLog> ReceiptAuditLogs => Set<ReceiptAuditLog>();
    public DbSet<NfeRequest> NfeRequests => Set<NfeRequest>();
    public DbSet<NfeRequestAuditLog> NfeRequestAuditLogs => Set<NfeRequestAuditLog>();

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
            e.Property(p => p.FirstOpenedByName).HasMaxLength(200);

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
            e.Property(i => i.Id).ValueGeneratedNever();
            e.Property(i => i.ProductName).HasMaxLength(255).IsRequired();
            e.Property(i => i.Quantity).HasColumnType("numeric(18,3)");
            e.Property(i => i.UnitOfMeasure).HasConversion<string>();
            e.Property(i => i.Position).HasDefaultValue(0);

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

        modelBuilder.HasSequence<int>("ReceiptNumberSeq")
            .StartsAt(1)
            .IncrementsBy(1);

        modelBuilder.Entity<Receipt>(e =>
        {
            e.HasKey(r => r.Id);

            e.Property(r => r.ReceiptNumber)
                .HasDefaultValueSql("nextval('\"ReceiptNumberSeq\"')");

            e.HasIndex(r => r.ReceiptNumber).IsUnique();
            e.Property(r => r.Amount).HasColumnType("numeric(12,2)");
            e.Property(r => r.EmitterName).HasMaxLength(200).IsRequired();
            e.Property(r => r.DocumentType).HasMaxLength(10).IsRequired();
            e.Property(r => r.Document).HasMaxLength(18).IsRequired();
            e.Property(r => r.AmountInWords).HasMaxLength(500).IsRequired();
            e.Property(r => r.ReferringTo).HasMaxLength(500).IsRequired();
            e.Property(r => r.IssuedByName).HasMaxLength(200).IsRequired();

            e.HasOne(r => r.IssuedBy)
                .WithMany()
                .HasForeignKey(r => r.IssuedById)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<CompanySettings>(e =>
        {
            e.HasKey(c => c.Id);
            e.Property(c => c.CompanyName).HasMaxLength(200);
            e.Property(c => c.Cnpj).HasMaxLength(18);
            e.Property(c => c.Cep).HasMaxLength(9);
            e.Property(c => c.Address).HasMaxLength(300);
            e.Property(c => c.Number).HasMaxLength(20);
            e.Property(c => c.Neighborhood).HasMaxLength(100);
            e.Property(c => c.City).HasMaxLength(100);
            e.Property(c => c.State).HasMaxLength(2);
        });

        modelBuilder.Entity<ReceiptAuditLog>(e =>
        {
            e.HasKey(l => l.Id);
            e.Property(l => l.Action).HasMaxLength(10).IsRequired();
            e.Property(l => l.ActionByName).HasMaxLength(200).IsRequired();

            e.HasOne(l => l.Receipt)
                .WithMany(r => r.AuditLogs)
                .HasForeignKey(l => l.ReceiptId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(l => l.ActionByUser)
                .WithMany()
                .HasForeignKey(l => l.ActionByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.HasSequence<int>("NfeRequestNumberSeq")
            .StartsAt(1)
            .IncrementsBy(1);

        modelBuilder.Entity<NfeRequest>(e =>
        {
            e.HasKey(n => n.Id);

            e.Property(n => n.NfeRequestNumber)
                .HasDefaultValueSql("nextval('\"NfeRequestNumberSeq\"')");

            e.HasIndex(n => n.NfeRequestNumber).IsUnique();
            e.Property(n => n.TipoLancamento).HasConversion<string>();
            e.Property(n => n.Prioridade).HasConversion<string>();
            e.Property(n => n.Status).HasConversion<string>();
            e.Property(n => n.NfeNumero).HasMaxLength(50);
            e.Property(n => n.Fornecedor).HasMaxLength(200).IsRequired();
            e.Property(n => n.PurchaseRequestNumber).HasMaxLength(30);
            e.Property(n => n.JustificativaRecusa).HasMaxLength(500);
            e.Property(n => n.RequestedByName).HasMaxLength(200).IsRequired();
            e.Property(n => n.ProcessedByName).HasMaxLength(200);

            e.HasOne(n => n.RequestedBy)
                .WithMany()
                .HasForeignKey(n => n.RequestedById)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(n => n.ProcessedBy)
                .WithMany()
                .HasForeignKey(n => n.ProcessedById)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(n => n.PurchaseRequest)
                .WithMany()
                .HasForeignKey(n => n.PurchaseRequestId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<NfeRequestAuditLog>(e =>
        {
            e.HasKey(l => l.Id);
            e.Property(l => l.Action).HasMaxLength(10).IsRequired();
            e.Property(l => l.ActionByName).HasMaxLength(200).IsRequired();

            e.HasOne(l => l.NfeRequest)
                .WithMany(n => n.AuditLogs)
                .HasForeignKey(l => l.NfeRequestId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(l => l.ActionByUser)
                .WithMany()
                .HasForeignKey(l => l.ActionByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
