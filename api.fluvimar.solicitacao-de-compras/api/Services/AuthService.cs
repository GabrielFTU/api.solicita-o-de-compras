using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PurchaseRequestApi.Data;
using PurchaseRequestApi.DTOs.Auth;
using PurchaseRequestApi.Entities;
using PurchaseRequestApi.Helpers;
using PurchaseRequestApi.Interfaces;

namespace PurchaseRequestApi.Services;

public class AuthService(AppDbContext db, IConfiguration config) : IAuthService
{
    public async Task<TokenResponseDto> RegisterAsync(RegisterDto dto)
    {
        if (await db.Users.AnyAsync(u => u.Username == dto.Username.ToLower()))
            throw new InvalidOperationException("Nome de usuário já está em uso.");

        var user = User.Create(dto.Name, dto.Username, BCrypt.Net.BCrypt.HashPassword(dto.Password), dto.Role);

        db.Users.Add(user);
        await db.SaveChangesAsync();
        await db.Entry(user).Reference(u => u.Funcao).LoadAsync();

        return GenerateToken(user);
    }

    public async Task<TokenResponseDto> LoginAsync(LoginDto dto)
    {
        var user = await db.Users
            .Include(u => u.Funcao)
            .FirstOrDefaultAsync(u => u.Username == dto.Username.ToLower() && u.IsActive)
            ?? throw new InvalidCredentialsException("Usuário ou senha inválidos.");

        if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            throw new InvalidCredentialsException("Usuário ou senha inválidos.");

        return GenerateToken(user);
    }

    private TokenResponseDto GenerateToken(User user)
    {
        var secret = Environment.GetEnvironmentVariable("JWT_SECRET")
            ?? config["JwtSettings:Secret"]
            ?? throw new InvalidOperationException("JWT_SECRET não configurado.");

        var issuer = Environment.GetEnvironmentVariable("JWT_ISSUER") ?? config["JwtSettings:Issuer"];
        var audience = Environment.GetEnvironmentVariable("JWT_AUDIENCE") ?? config["JwtSettings:Audience"];
        var expiresAt = DateTime.UtcNow.AddDays(
            int.TryParse(Environment.GetEnvironmentVariable("JWT_EXPIRES_DAYS") ?? config["JwtSettings:ExpiresInDays"], out var d) ? d : 7);

        var permissions = user.Funcao?.Permissions.ToArray() ?? [];

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.Username),
            new("fullname", user.Name),
            new(ClaimTypes.Role, user.Role.ToString())
        };
        claims.AddRange(permissions.Select(p => new Claim("permission", p)));

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256)
        );

        return new TokenResponseDto(
            Id: user.Id,
            Token: new JwtSecurityTokenHandler().WriteToken(token),
            Name: user.Name,
            Username: user.Username,
            Role: user.Role.ToString(),
            ExpiresAt: expiresAt,
            Permissions: permissions
        );
    }
}
