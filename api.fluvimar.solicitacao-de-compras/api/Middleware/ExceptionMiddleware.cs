using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PurchaseRequestApi.Helpers;

namespace PurchaseRequestApi.Middleware;

public class ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Erro não tratado: {Message}", ex.Message);
            await HandleExceptionAsync(context, ex);
        }
    }

    private static Task HandleExceptionAsync(HttpContext context, Exception ex)
    {
        var (statusCode, message) = ex switch
        {
            InvalidCredentialsException   => (HttpStatusCode.Unauthorized, ex.Message),
            KeyNotFoundException           => (HttpStatusCode.NotFound, ex.Message),
            UnauthorizedAccessException   => (HttpStatusCode.Forbidden, ex.Message),
            InvalidOperationException     => (HttpStatusCode.BadRequest, ex.Message),
            ArgumentException             => (HttpStatusCode.BadRequest, ex.Message),
            DbUpdateConcurrencyException  => (HttpStatusCode.Conflict, "Esta solicitação foi alterada por outro usuário enquanto você editava. Recarregue a página e tente novamente."),
            DbUpdateException dbEx        => (HttpStatusCode.ServiceUnavailable, dbEx.InnerException?.Message ?? dbEx.Message),
            _ => (HttpStatusCode.InternalServerError, "Ocorreu um erro interno. Tente novamente mais tarde.")
        };

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)statusCode;

        var response = JsonSerializer.Serialize(new { message });
        return context.Response.WriteAsync(response);
    }
}
