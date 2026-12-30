using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PBL6.Models;
using PBL6.Dtos;
using PBL6.Services;

namespace PBL6.Controllers;

[Authorize]
[Route("api/[controller]")]
[ApiController]
public class CaseController : ControllerBase {
    public CaseController(AppDbContext db, ScanImageService serv)
    {
        _imgServ = serv;
        _db = db;
    }

    // TODO: include all information with Case by default or split into
    // different APIs?

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CaseDto>> Get(int id)
    {
        var cas = await _db.Cases
            .Include(c => c.Patient)
            .Include(c => c.ReviewStatus)
            .Include(c => c.ReviewedBy)
            .FirstOrDefaultAsync(c => c.Id == id);
        if (cas == null)
            return NotFound();
        return Ok(new CaseDto(cas));
    }

    [HttpGet("{id:int}/icount")]
    public async Task<ActionResult<int>> ImageCount(int id)
        => await _db.ScanImages.CountAsync(i => i.CaseId == id);

    [HttpGet("{id:int}/images")]
    public async Task<ActionResult<ICollection<ScanImageDto>>> GetImages(int id)
    {
        var imgs = await _db.ScanImages
            .Include(i => i.Result)
                .ThenInclude(r => r!.Boxes)
            .Where(i => i.CaseId == id)
            .OrderBy(i => i.Id)
            .ToListAsync();

        return Ok(imgs.Select(i => new ScanImageDto(i)));
    }

    [HttpPost("{id:int}/approve")]
    public async Task<IActionResult> Approve(int id, [FromBody] string note)
    {
        var cas = await _db.Cases.FindAsync(id);
        if (cas == null)
            return NotFound();

        if (cas.StatusId != StatusIds.Done.Id)
            return Conflict("Can only mark Done cases");

        cas.ReviewStatus = await _db.ReviewStatuses
            .FindAsync(Models.StatusIds.Confirmed.Id);

        cas.Note = note;
        MarkReviewed(cas);

        await _db.SaveChangesAsync();
        return Ok();
    }

    [HttpPost("{id:int}/deny")]
    public async Task<IActionResult> Deny(int id, [FromBody] string note)
    {
        var cas = await _db.Cases.FindAsync(id);
        if (cas == null)
            return NotFound();

        if (cas.StatusId != StatusIds.Done.Id)
            return Conflict("Can only mark Done cases");

        cas.ReviewStatus = await _db.ReviewStatuses
            .FindAsync(Models.StatusIds.Denied.Id);

        cas.Note = note;
        MarkReviewed(cas);

        await _db.SaveChangesAsync();
        return Ok();
    }

    [HttpPost("{id:int}/retry")]
    public async Task<IActionResult> Retry(int id)
    {
        int updated = await _db.Cases
            .Where(c => c.Id == id && c.StatusId == StatusIds.Failed.Id)
            .ExecuteUpdateAsync(s => s.SetProperty(
                    c => c.StatusId, StatusIds.Pending.Id
                )
            );

        if (updated == 1)
            return Accepted();

        return await _db.Cases.AnyAsync(c => c.Id == id)
            ? Conflict("Only failed cases can be retried")
            : NotFound();
    }

    [HttpPost("create")]
    [RequestSizeLimit(150_000_000)]
    [RequestFormLimits(MultipartBodyLengthLimit = 150_000_000)]
    public async Task<IActionResult> Create([FromForm] CaseCreateDto req)
    {
        if (req.Images == null || req.Images.Count == 0)
            return BadRequest("At least one image is required");

        using var transaction = await _db.Database.BeginTransactionAsync();

        try {
            var newCase = new Case {
                CreatedAt = DateTime.UtcNow,
                Note = req.Note ?? string.Empty,
                PatientId = req.PatientId,
                StatusId = StatusIds.Pending.Id,
            };

            _db.Cases.Add(newCase);
            await _db.SaveChangesAsync();

            if (req.Images != null && req.Images.Count > 0) {
                foreach (var file in req.Images)
                    await _imgServ.Upload(file, newCase.Id, CurrentUserId());

                await _db.SaveChangesAsync();
            }

            await transaction.CommitAsync();
            return Ok(new CaseDto(newCase));
        }
        catch {
            await transaction.RollbackAsync();
            return StatusCode(500);
        }
    }

    private int CurrentUserId()
        => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private void MarkReviewed(Case cas)
    {
        cas.ReviewerId = CurrentUserId();
        cas.ReviewedAt = DateTime.UtcNow;
    }

    private readonly AppDbContext _db;
    private readonly ScanImageService _imgServ;
}

