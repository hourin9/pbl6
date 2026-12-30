using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

using PBL6.Dtos;

namespace PBL6.Controllers;

[Route("api/[controller]")]
[ApiController]
public class AuthController : ControllerBase {
    public AuthController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto m)
    {
        var usr = await _db.Users.FirstOrDefaultAsync(u => u.Name == m.Name);
        if (usr == null)
            return Unauthorized("Invalid username or password");

        if (m.Password != usr.PasswordHash)
            return Unauthorized("Invalid username or password");

        usr.OnShift = true;
        await _db.SaveChangesAsync();

        var claims = new List<Claim> {
            new Claim(ClaimTypes.NameIdentifier, usr.Id.ToString()),
            new Claim(ClaimTypes.Name, usr.Name),
            new Claim(ClaimTypes.Role, usr.IsAdmin ? "admin" : "user"),
        };

        var claimsIdn = new ClaimsIdentity(
            claims,
            CookieAuthenticationDefaults.AuthenticationScheme
        );

        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(claimsIdn)
        );

        return Ok(new { usr.FullName });
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        if (int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId)) {
            await _db.Users
                .Where(u => u.Id == userId)
                .ExecuteUpdateAsync(s => s.SetProperty(u => u.OnShift, false));
        }

        await HttpContext.SignOutAsync(
            CookieAuthenticationDefaults.AuthenticationScheme
        );
        return Ok();
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        int id = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var usr = await _db.Users.FindAsync(id);
        if (usr == null)
            return Unauthorized();

        return Ok(new { usr.Name, usr.FullName, usr.IsAdmin });
    }

    private readonly AppDbContext _db;
}

