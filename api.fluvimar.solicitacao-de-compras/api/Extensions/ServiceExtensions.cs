using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using PurchaseRequestApi.Data;
using PurchaseRequestApi.Interfaces;
using PurchaseRequestApi.Services;

namespace PurchaseRequestApi.Extensions;

public static class ServiceExtensions
{
    public static IServiceCollection AddCorsPolicy(this IServiceCollection services)
    {
        var origins = (Environment.GetEnvironmentVariable("CORS_ORIGINS") ?? "http://localhost:3000")
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        services.AddCors(opt => opt.AddDefaultPolicy(policy =>
            policy.WithOrigins(origins)
                  .AllowAnyHeader()
                  .AllowAnyMethod()
                  .AllowCredentials()));

        return services;
    }

    public static IServiceCollection AddApplicationServices(this IServiceCollection services, IConfiguration config)
    {
        services.AddControllers()
            .AddJsonOptions(opt =>
                opt.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter()));
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IPurchaseRequestService, PurchaseRequestService>();
        services.AddScoped<IAlmoxarifadoService, AlmoxarifadoService>();
        services.AddScoped<IFuncaoService, FuncaoService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IReceiptService, ReceiptService>();
        services.AddScoped<ICompanySettingsService, CompanySettingsService>();
        services.AddScoped<INfeRequestService, NfeRequestService>();
        services.AddDbContext<AppDbContext>(opt =>
            opt.UseNpgsql(BuildConnectionString()));

        return services;
    }

    public static IServiceCollection AddJwtAuthentication(this IServiceCollection services, IConfiguration config)
    {
        var secret = Environment.GetEnvironmentVariable("JWT_SECRET")
            ?? config["JwtSettings:Secret"]
            ?? throw new InvalidOperationException("JWT_SECRET não configurado.");

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(opt =>
            {
                opt.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret)),
                    ValidateIssuer = true,
                    ValidIssuer = Environment.GetEnvironmentVariable("JWT_ISSUER") ?? config["JwtSettings:Issuer"],
                    ValidateAudience = true,
                    ValidAudience = Environment.GetEnvironmentVariable("JWT_AUDIENCE") ?? config["JwtSettings:Audience"],
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero
                };
            });

        services.AddAuthorization(opt =>
        {
            opt.AddPolicy("PermCriarSolicitacao", p => p.RequireAssertion(ctx =>
                ctx.User.IsInRole("Admin") ||
                ctx.User.HasClaim("permission", "criar_solicitacao")));

            opt.AddPolicy("PermAlterarStatus", p => p.RequireAssertion(ctx =>
                ctx.User.IsInRole("Admin") ||
                ctx.User.HasClaim("permission", "alterar_status") ||
                ctx.User.HasClaim("permission", "editar_compras")));

            opt.AddPolicy("PermGerenciarRecibos", p => p.RequireAssertion(ctx =>
                ctx.User.IsInRole("Admin") ||
                ctx.User.HasClaim("permission", "gerenciar_recibos")));

            opt.AddPolicy("PermExcluirSolicitacao", p => p.RequireAssertion(ctx =>
                ctx.User.IsInRole("Admin") ||
                ctx.User.HasClaim("permission", "excluir_solicitacao")));

            opt.AddPolicy("PermCriarNfe", p => p.RequireAssertion(ctx =>
                ctx.User.IsInRole("Admin") ||
                ctx.User.HasClaim("permission", "criar_nfe")));

            opt.AddPolicy("PermLancarNfe", p => p.RequireAssertion(ctx =>
                ctx.User.IsInRole("Admin") ||
                ctx.User.HasClaim("permission", "lancar_nfe")));

            opt.AddPolicy("PermVerNfe", p => p.RequireAssertion(ctx =>
                ctx.User.IsInRole("Admin") ||
                ctx.User.HasClaim("permission", "criar_nfe") ||
                ctx.User.HasClaim("permission", "lancar_nfe") ||
                ctx.User.HasClaim("permission", "visualizar_nfe_financeiro")));
        });
        return services;
    }

    public static IServiceCollection AddLoginRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(opt =>
        {
            opt.AddFixedWindowLimiter("login", cfg =>
            {
                cfg.Window             = TimeSpan.FromMinutes(1);
                cfg.PermitLimit        = 10;
                cfg.QueueLimit         = 0;
                cfg.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
            });
            opt.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            opt.OnRejected = async (ctx, _) =>
            {
                ctx.HttpContext.Response.ContentType = "application/json";
                await ctx.HttpContext.Response.WriteAsync(
                    System.Text.Json.JsonSerializer.Serialize(new
                    {
                        message = "Muitas tentativas de login. Aguarde 1 minuto e tente novamente."
                    }));
            };
        });
        return services;
    }

    public static IServiceCollection AddSwaggerWithJwt(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(opt =>
        {
            opt.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "Fluvimar - Solicitação de Compras API",
                Version = "v1",
                Description = "API para gerenciamento de solicitações de compras."
            });

            var scheme = new OpenApiSecurityScheme
            {
                Name = "Authorization",
                Type = SecuritySchemeType.Http,
                Scheme = "Bearer",
                BearerFormat = "JWT",
                In = ParameterLocation.Header,
                Description = "Insira o token JWT. Ex: Bearer {token}"
            };

            opt.AddSecurityDefinition("Bearer", scheme);
            opt.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
                    },
                    Array.Empty<string>()
                }
            });
        });

        return services;
    }

    public static async Task ApplyMigrationsAsync(this IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<AppDbContext>>();

        const int maxAttempts = 6;
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                await db.Database.MigrateAsync();
                return;
            }
            catch (Exception ex) when (attempt < maxAttempts)
            {
                var delay = TimeSpan.FromSeconds(Math.Pow(2, attempt));
                logger.LogWarning(ex,
                    "Falha ao aplicar migrations (tentativa {Attempt}/{MaxAttempts}). Tentando novamente em {Delay}s.",
                    attempt, maxAttempts, delay.TotalSeconds);
                await Task.Delay(delay);
            }
        }
    }

    private static string BuildConnectionString()
    {
        var host = Env("DB_HOST", "localhost");
        var port = Env("DB_PORT", "5432");
        var name = Env("DB_NAME", "fluvimar_compras");
        var user = Env("DB_USER", "postgres");
        var pass = Env("DB_PASSWORD", "postgres");

        return $"Host={host};Port={port};Database={name};Username={user};Password={pass}";
    }

    private static string Env(string key, string fallback) =>
        Environment.GetEnvironmentVariable(key) ?? fallback;
}
