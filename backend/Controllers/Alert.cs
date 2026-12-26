using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PBL6.Dtos;

namespace PBL6.Controllers;

[Authorize]
[Route("api/[controller]")]
[ApiController]
public class AlertController : ControllerBase {
    public AlertController(AppDbContext db)
    {
        _db = db;
    }

    // My unacknowledged alerts, newest first
    [HttpGet]
    public async Task<ActionResult<ICollection<AlertDto>>> Get()
    {
        int me = CurrentUserId();
        var alerts = await _db.Alerts
            .Where(a => a.SentToId == me && !a.Acknowledged)
            .OrderByDescending(a => a.SentAt)
            .ToListAsync();

        return Ok(alerts.Select(a => new AlertDto(a)));
    }

    [HttpPost("{id:int}/ack")]
    public async Task<IActionResult> Acknowledge(int id)
    {
        int me = CurrentUserId();
        var alert = await _db.Alerts
            .FirstOrDefaultAsync(a => a.Id == id && a.SentToId == me);
        if (alert == null)
            return NotFound();

        if (!alert.Acknowledged) {
            alert.Acknowledged = true;
            alert.AcknowledgedTime = DateTime.UtcNow;
            await _db.SaveChangesAsync();
        }

        return Ok();
    }

    private int CurrentUserId()
        => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private readonly AppDbContext _db;
}
