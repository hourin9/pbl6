using PBL6.Models;

namespace PBL6.Services.Ai;

// HeatmapPaths: ScanImage.Id -> local path of the downloaded CAM PNG.
public record AiPredictResult(
    PredictResponse Response,
    IReadOnlyDictionary<int, string> HeatmapPaths);

public interface IAiService {
    // c.Images must be loaded. Transient errors have already been retried.
    Task<AiPredictResult> PredictAsync(Case c, CancellationToken ct);
}

