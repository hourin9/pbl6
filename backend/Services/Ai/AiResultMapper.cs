using PBL6.Models;

namespace PBL6.Services.Ai;

public record MappedResult(List<DetectionResult> Results, int PriorityLevel);

public static class AiResultMapper {
    private static readonly string[] Subtypes = {
        "epidural", "intraparenchymal", "intraventricular", "subarachnoid", "subdural",
    };
    private static readonly string[] AllLabels = Subtypes.Append("any").ToArray();

    public const int PriorityNormal = 0;
    public const int PriorityUrgent = 2;

    public static MappedResult Map(Case c, AiPredictResult ai, AiOptions opts, ILogger log)
    {
        var byId = c.Images.ToDictionary(i => i.Id);
        var results = new List<DetectionResult>();

        foreach (var slice in ai.Response.Slices) {
            // Always map by scan_image_id, never by position (the AI may drop slices).
            if (!int.TryParse(slice.ScanImageId, out var imageId) || !byId.ContainsKey(imageId)) {
                log.LogWarning("Case {CaseId}: AI returned unknown scan_image_id '{Id}', skipped",
                    c.Id, slice.ScanImageId);
                continue;
            }

            bool has = ExceedsThreshold(slice.Probs, opts);
            ai.HeatmapPaths.TryGetValue(imageId, out var heatmap);

            results.Add(new DetectionResult {
                ScanImageId = imageId,
                HasHemorrhage = has,
                HemorrhageType = has ? (slice.TopSubtype ?? TopSubtype(slice.Probs)) : null,
                Location = null,   // model does not localize
                Volume = null,     // model does not measure volume
                Confidence = (float)(slice.Probs.TryGetValue("any", out var any) ? any : 0),
                HeatmapPath = heatmap,
                Epidural = Probability(slice.Probs, "epidural"),
                Intraparenchymal = Probability(slice.Probs, "intraparenchymal"),
                Intraventricular = Probability(slice.Probs, "intraventricular"),
                Subarachnoid = Probability(slice.Probs, "subarachnoid"),
                Subdural = Probability(slice.Probs, "subdural"),
                Boxes = (slice.BBoxes ?? new()).Select(b => new BoundingBox {
                    Label = b.Label ?? "any",
                    Score = (float)b.Score,
                    X1 = (float)b.X1,
                    Y1 = (float)b.Y1,
                    X2 = (float)b.X2,
                    Y2 = (float)b.Y2,
                    Source = b.Source,
                }).ToList(),
            });
        }

        int priority = ExceedsThreshold(ai.Response.CaseScores, opts)
            ? PriorityUrgent
            : PriorityNormal;

        return new MappedResult(results, priority);
    }

    private static float? Probability(Dictionary<string, double> probs, string label)
        => probs.TryGetValue(label, out var p) ? (float)p : null;

    private static bool ExceedsThreshold(Dictionary<string, double> scores, AiOptions opts)
    {
        foreach (var label in AllLabels) {
            if (scores.TryGetValue(label, out var p)
                && opts.Thresholds.TryGetValue(label, out var t)
                && p >= t)
                return true;
        }
        return false;
    }

    private static string? TopSubtype(Dictionary<string, double> probs)
        => Subtypes.Where(probs.ContainsKey).OrderByDescending(s => probs[s]).FirstOrDefault();
}

