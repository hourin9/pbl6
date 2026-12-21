using PBL6.Models;

namespace PBL6.Services.Ai;

// For testing the queue/worker without a GPU server (AiService:UseMock = true).
// Marks the middle slice as a subdural hemorrhage, everything else as normal.
public class MockAiService : IAiService {
    public async Task<AiPredictResult> PredictAsync(Case c, CancellationToken ct)
    {
        Console.WriteLine("called MockAIService");

        var images = c.Images.OrderBy(i => i.Id).ToList();
        if (images.Count == 0)
            throw new AiPermanentException("EMPTY_IMAGES", "Case has no images.");

        await Task.Delay(TimeSpan.FromSeconds(3), ct); // so "Processing" is observable

        int mid = images.Count / 2;
        var response = new PredictResponse {
            SchemaVersion = "1.0",
            CaseId = c.Id.ToString(),
            Status = "ok",
            NSlices = images.Count,
        };

        for (int i = 0; i < images.Count; i++) {
            bool hit = i == mid;
            response.Slices.Add(new SliceResult {
                ScanImageId = images[i].Id.ToString(),
                SliceIdx = i,
                ZPosition = i * 5.0,
                IsSuspicious = hit,
                TopSubtype = hit ? "subdural" : null,
                Probs = new() {
                    ["epidural"] = 0.01,
                    ["intraparenchymal"] = 0.01,
                    ["intraventricular"] = 0.01,
                    ["subarachnoid"] = 0.01,
                    ["subdural"] = hit ? 0.97 : 0.01,
                    ["any"] = hit ? 0.99 : 0.02,
                },
            });
        }

        response.CaseScores = new() {
            ["epidural"] = 0.01,
            ["intraparenchymal"] = 0.01,
            ["intraventricular"] = 0.01,
            ["subarachnoid"] = 0.01,
            ["subdural"] = 0.97,
            ["any"] = 0.99,
        };

        return new AiPredictResult(response, new Dictionary<int, string>());
    }
}

