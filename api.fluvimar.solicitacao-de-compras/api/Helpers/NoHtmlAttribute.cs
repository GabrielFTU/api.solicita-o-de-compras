using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;

namespace PurchaseRequestApi.Helpers;

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter)]
public sealed partial class NoHtmlAttribute : ValidationAttribute
{
    protected override ValidationResult? IsValid(object? value, ValidationContext context)
    {
        if (value is not string s || string.IsNullOrEmpty(s)) return ValidationResult.Success;
        return HtmlTagPattern().IsMatch(s)
            ? new ValidationResult("O campo não pode conter HTML ou scripts.")
            : ValidationResult.Success;
    }

    [GeneratedRegex(@"<[^>]+>", RegexOptions.None, matchTimeoutMilliseconds: 200)]
    private static partial Regex HtmlTagPattern();
}
