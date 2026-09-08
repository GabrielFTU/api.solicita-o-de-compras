using PurchaseRequestApi.Enums;

namespace PurchaseRequestApi.Helpers;

public static class StatusTransitions
{
    private static readonly Dictionary<PurchaseStatus, PurchaseStatus[]> Valid = new()
    {
        [PurchaseStatus.Solicitado]          = [PurchaseStatus.EmCotacao],
        [PurchaseStatus.EmCotacao]           = [PurchaseStatus.AguardandoEntrega],
        [PurchaseStatus.AguardandoEntrega]   = [PurchaseStatus.EntregueOk, PurchaseStatus.EntregueParcia, PurchaseStatus.EntregueNaoConforme],
        [PurchaseStatus.EntregueParcia]      = [PurchaseStatus.AguardandoEntrega, PurchaseStatus.TotalmenteAtendido],
        [PurchaseStatus.EntregueNaoConforme] = [PurchaseStatus.EmCotacao, PurchaseStatus.AguardandoEntrega],
        [PurchaseStatus.EntregueOk]          = [PurchaseStatus.TotalmenteAtendido],
        [PurchaseStatus.TotalmenteAtendido]  = [],
        [PurchaseStatus.Recusado]            = []
    };

    public static bool IsValid(PurchaseStatus from, PurchaseStatus to) =>
        Valid.TryGetValue(from, out var allowed) && allowed.Contains(to);

    public static string[] AllowedNext(PurchaseStatus current) =>
        Valid.TryGetValue(current, out var allowed)
            ? allowed.Select(s => s.ToString()).ToArray()
            : [];
}
