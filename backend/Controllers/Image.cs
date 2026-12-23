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
public class ImageController : ControllerBase {
    public ImageController(AppDbContext db, ScanImageService s)
    {
        _db = db;
        _imgServ = s;
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var result = await _imgServ.Get(id);
        if (result == null)
            return NotFound();

        return File(result, "application/dicom");
    }

    [HttpGet("{id:int}/heatmap")]
    public async Task<IActionResult> GetHeatmap(int id)
    {
        var path = await _db.DetectionResults
            .Where(r => r.ScanImageId == id)
            .Select(r => r.HeatmapPath)
            .FirstOrDefaultAsync();

        if (path == null || !System.IO.File.Exists(path))
            return NotFound();

        return PhysicalFile(path, "image/png");
    }

    [HttpGet("{id:int}/result")]
    public async Task<IActionResult> GetDetectionResult(int id)
    {
        var res = await _db.DetectionResults
            .Where(r => r.ScanImageId == id)
            .FirstOrDefaultAsync();

        if (res == null)
            return NotFound();

        return Ok(new Dtos.DetectionResultDto(res));
    }

    private readonly AppDbContext _db;
    private readonly ScanImageService _imgServ;
}

