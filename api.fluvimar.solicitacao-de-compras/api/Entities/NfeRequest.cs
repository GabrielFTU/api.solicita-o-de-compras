using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Enums;
using PurchaseRequestApi.Helpers;

namespace PurchaseRequestApi.Entities;

public sealed class NfeRequest
{
    private NfeRequest() { }

    public Guid Id { get; private set; }
    public int NfeRequestNumber { get; private set; }

    public NfeTipoLancamento TipoLancamento { get; private set; }
    public string? NfeNumero { get; private set; }
    public string Fornecedor { get; private set; } = string.Empty;
    public NfePriority Prioridade { get; private set; }

    public Guid? PurchaseRequestId { get; private set; }
    public PurchaseRequest? PurchaseRequest { get; private set; }
    public string? PurchaseRequestNumber { get; private set; }

    public NfeStatus Status { get; private set; }
    public string? JustificativaRecusa { get; private set; }

    public Guid RequestedById { get; private set; }
    public User RequestedBy { get; private set; } = null!;
    public string RequestedByName { get; private set; } = string.Empty;
    public DateTime CreatedAt { get; private set; }

    public Guid? ProcessedById { get; private set; }
    public User? ProcessedBy { get; private set; }
    public string? ProcessedByName { get; private set; }
    public DateTime? ProcessedAt { get; private set; }

    public DateTime UpdatedAt { get; private set; }

    private List<NfeRequestAuditLog> _auditLogs = [];
    [BackingField(nameof(_auditLogs))]
    public IReadOnlyCollection<NfeRequestAuditLog> AuditLogs => _auditLogs;

    public static NfeRequest Create(
        NfeTipoLancamento tipoLancamento, string? nfeNumero, string fornecedor,
        NfePriority prioridade, Guid? purchaseRequestId, string? purchaseRequestNumber,
        Guid requestedById, string requestedByName) => new()
    {
        Id                    = Guid.NewGuid(),
        TipoLancamento        = tipoLancamento,
        NfeNumero             = nfeNumero?.Trim(),
        Fornecedor            = fornecedor.Trim(),
        Prioridade            = prioridade,
        PurchaseRequestId     = purchaseRequestId,
        PurchaseRequestNumber = purchaseRequestNumber,
        Status                = NfeStatus.Pendente,
        RequestedById         = requestedById,
        RequestedByName       = requestedByName,
        CreatedAt             = DateTime.UtcNow,
        UpdatedAt             = DateTime.UtcNow
    };

    public List<FieldChange> Update(
        NfeTipoLancamento tipoLancamento, string? nfeNumero, string fornecedor,
        NfePriority prioridade, Guid? purchaseRequestId, string? purchaseRequestNumber)
    {
        if (Status != NfeStatus.Pendente && Status != NfeStatus.Recusado)
            throw new InvalidOperationException("Só é possível editar solicitações pendentes ou recusadas.");

        var changes = new List<FieldChange>();

        if (Status == NfeStatus.Recusado)
        {
            changes.Add(new FieldChange("Status", Status.ToString(), NfeStatus.Pendente.ToString()));
            Status              = NfeStatus.Pendente;
            JustificativaRecusa = null;
            ProcessedById       = null;
            ProcessedByName     = null;
            ProcessedAt         = null;
        }

        if (TipoLancamento != tipoLancamento)
        {
            changes.Add(new FieldChange("Tipo de Lançamento", TipoLancamento.ToString(), tipoLancamento.ToString()));
            TipoLancamento = tipoLancamento;
        }
        var novoNfeNumero = nfeNumero?.Trim();
        if (NfeNumero != novoNfeNumero)
        {
            changes.Add(new FieldChange("Número da NFE", NfeNumero, novoNfeNumero));
            NfeNumero = novoNfeNumero;
        }
        var novoFornecedor = fornecedor.Trim();
        if (Fornecedor != novoFornecedor)
        {
            changes.Add(new FieldChange("Fornecedor", Fornecedor, novoFornecedor));
            Fornecedor = novoFornecedor;
        }
        if (Prioridade != prioridade)
        {
            changes.Add(new FieldChange("Prioridade", Prioridade.ToString(), prioridade.ToString()));
            Prioridade = prioridade;
        }
        if (PurchaseRequestId != purchaseRequestId)
        {
            changes.Add(new FieldChange("Solicitação de Compra vinculada", PurchaseRequestNumber, purchaseRequestNumber));
            PurchaseRequestId     = purchaseRequestId;
            PurchaseRequestNumber = purchaseRequestNumber;
        }

        if (changes.Count > 0) UpdatedAt = DateTime.UtcNow;
        return changes;
    }

    public FieldChange Lancar(Guid userId, string userName)
    {
        if (Status != NfeStatus.Pendente)
            throw new InvalidOperationException("Esta solicitação já foi processada.");

        var change = new FieldChange("Status", Status.ToString(), NfeStatus.Lancado.ToString());
        Status          = NfeStatus.Lancado;
        ProcessedById   = userId;
        ProcessedByName = userName;
        ProcessedAt     = DateTime.UtcNow;
        UpdatedAt       = DateTime.UtcNow;
        return change;
    }

    public List<FieldChange> Recusar(Guid userId, string userName, string justificativa)
    {
        if (Status != NfeStatus.Pendente)
            throw new InvalidOperationException("Esta solicitação já foi processada.");

        var justificativaTrim = justificativa.Trim();
        var changes = new List<FieldChange>
        {
            new("Status", Status.ToString(), NfeStatus.Recusado.ToString()),
            new("Justificativa", null, justificativaTrim),
        };
        Status               = NfeStatus.Recusado;
        JustificativaRecusa  = justificativaTrim;
        ProcessedById        = userId;
        ProcessedByName      = userName;
        ProcessedAt          = DateTime.UtcNow;
        UpdatedAt            = DateTime.UtcNow;
        return changes;
    }
}
