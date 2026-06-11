namespace PurchaseRequestApi.Middleware;

public class SecurityHeadersMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var headers = context.Response.Headers;
        headers["X-Content-Type-Options"]    = "nosniff";
        headers["X-Frame-Options"]           = "DENY";
        headers["X-XSS-Protection"]          = "0";
        headers["Referrer-Policy"]           = "strict-origin-when-cross-origin";
        headers["Content-Security-Policy"]   = "default-src 'none'; frame-ancestors 'none'";
        headers["Permissions-Policy"]        = "geolocation=(), camera=(), microphone=()";
        headers.Remove("Server");

        await next(context);
    }
}
