namespace PurchaseRequestApi.Helpers;

public sealed class InvalidCredentialsException(string message) : Exception(message);
