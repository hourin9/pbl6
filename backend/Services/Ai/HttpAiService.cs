using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using Microsoft.Extensions.Options;
using PBL6.Models;

namespace PBL6.Services.Ai;

public class HttpAiService : IAiService {
    public HttpAiService(
        HttpClient http,
        IOptions<AiOptions> opts,
        IWebHostEnvironment env,
        ILogger<HttpAiService> log)
    {
        _http = http;
        _o = opts.Value;
        _env = env;
        _log = log;
    }

    public async Task<AiPredictResult> PredictAsync(Case c, CancellationToken ct)
    {
        var images = c.Images.OrderBy(i => i.Id).ToList();
        if (images.Count == 0)
            throw new AiPermanentException("EMPTY_IMAGES", "Case has no images.");

        foreach (var img in images) {
            if (!File.Exists(ResolveFile(img.FilePath)))
                throw new AiPermanentException("FILE_MISSING",
                    $"DICOM file for scan image {img.Id} not found on disk.");
        }

        var response = await PredictWithRetryAsync(c.Id, images, ct);
        var heatmaps = await DownloadHeatmapsAsync(c.Id, response, ct);
        return new AiPredictResult(response, heatmaps);
    }

    private async Task<PredictResponse> PredictWithRetryAsync(
        int caseId, List<ScanImage> images, CancellationToken ct)
    {
        int maxAttempts = 1 + Math.Max(0, _o.MaxRetries);

        for (int attempt = 1; ; attempt++) {
            try {
                return await PredictOnceAsync(caseId, images, ct);
            }
            catch (AiTransientException ex) when (attempt < maxAttempts) {
                var delay = TimeSpan.FromSeconds(5 * attempt); // 5s, 10s, ...
                _log.LogWarning(ex,
                    "AI predict for case {CaseId} failed (attempt {Attempt}/{Max}), retrying in {Delay}s",
                    caseId, attempt, maxAttempts, delay.TotalSeconds);
                await Task.Delay(delay, ct);
            }
        }
    }

    private async Task<PredictResponse> PredictOnceAsync(
        int caseId, List<ScanImage> images, CancellationToken ct)
    {
        try {
            // Streams are consumed by a send, so the form is rebuilt on every attempt.
            using var form = new MultipartFormDataContent();
            form.Add(new StringContent(caseId.ToString()), "case_id");
            form.Add(new StringContent(
                JsonSerializer.Serialize(images.Select(i => i.Id.ToString()))),
                "scan_image_ids");

            foreach (var img in images) {
                var content = new StreamContent(File.OpenRead(ResolveFile(img.FilePath)));
                content.Headers.ContentType = new MediaTypeHeaderValue("application/dicom");
                form.Add(content, "files", Path.GetFileName(img.FilePath));
            }

            using var req = new HttpRequestMessage(HttpMethod.Post,
                Url("/api/v1/predict?include_heatmap=true&include_preview=false")) {
                Content = form,
            };
            req.Headers.Add("X-API-Key", _o.ApiKey);
            req.Headers.Add("X-Request-ID", Guid.NewGuid().ToString());

            using var res = await _http.SendAsync(req, ct);
            var body = await res.Content.ReadAsStringAsync(ct);

            if (res.IsSuccessStatusCode) {
                var parsed = JsonSerializer.Deserialize<PredictResponse>(body, JsonOpts);
                if (parsed == null || parsed.Status != "ok")
                    throw new AiPermanentException("BAD_RESPONSE",
                        "AI server returned a 2xx response that is not status=ok.");
                return parsed;
            }

            var (code, message) = ParseError(body, res.StatusCode);

            // 503 MODEL_NOT_LOADED, 500 INFERENCE_ERROR, proxy 502/504: retry.
            if ((int)res.StatusCode >= 500)
                throw new AiTransientException(code, message);

            // 400, 401, 413, 422, ...: never retry.
            throw new AiPermanentException(code, message);
        }
        catch (HttpRequestException ex) {
            throw new AiTransientException("NETWORK", ex.Message, ex);
        }
        catch (TaskCanceledException ex) when (!ct.IsCancellationRequested) {
            throw new AiTransientException("TIMEOUT",
                $"No response within {_o.TimeoutSeconds}s.", ex);
        }
        catch (JsonException ex) {
            throw new AiPermanentException("BAD_RESPONSE", "Invalid JSON from AI server: " + ex.Message);
        }
    }

    // A missing heatmap does not fail the case: the detection result is still valid.
    private async Task<Dictionary<int, string>> DownloadHeatmapsAsync(
        int caseId, PredictResponse response, CancellationToken ct)
    {
        var saved = new Dictionary<int, string>();
        var dir = ResolveDir(Path.Combine(_o.HeatmapDirectory, caseId.ToString()));

        foreach (var slice in response.Slices) {
            if (string.IsNullOrEmpty(slice.HeatmapPath)) continue;
            if (!int.TryParse(slice.ScanImageId, out var imageId)) continue;

            try {
                Directory.CreateDirectory(dir);

                using var req = new HttpRequestMessage(HttpMethod.Get, Url(slice.HeatmapPath));
                req.Headers.Add("X-API-Key", _o.ApiKey);
                using var res = await _http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, ct);
                res.EnsureSuccessStatusCode();

                // File name is built from the parsed int, never from server-supplied text.
                var file = Path.Combine(dir, $"{imageId}_cam.png");
                await using (var fs = File.Create(file))
                    await res.Content.CopyToAsync(fs, ct);

                saved[imageId] = file;
            }
            catch (Exception ex) when (
                (ex is HttpRequestException || ex is IOException || ex is TaskCanceledException)
                && !ct.IsCancellationRequested)
            {
                _log.LogWarning(ex, "Could not download heatmap for scan image {ImageId}", imageId);
            }
        }

        return saved;
    }

    private static (string Code, string Message) ParseError(string body, HttpStatusCode status)
    {
        try {
            var err = JsonSerializer.Deserialize<AiErrorResponse>(body, JsonOpts);
            if (err?.Error != null) {
                var msg = err.Error.Message ?? "Unknown error";
                if (err.Error.ScanImageId != null)
                    msg += $" (scan_image_id={err.Error.ScanImageId})";
                return (err.Error.Code ?? "UNKNOWN", msg);
            }
        }
        catch (JsonException) { }

        var text = body.Length > 300 ? body[..300] : body;
        return ($"HTTP_{(int)status}", text);
    }

    private string Url(string path)
        => _o.BaseUrl.TrimEnd('/') + (path.StartsWith('/') ? path : "/" + path);

    private string ResolveFile(string path)
        => Path.IsPathRooted(path)
            ? path
            : Path.Combine(_env.WebRootPath ?? _env.ContentRootPath, path);

    private string ResolveDir(string path)
        => Path.IsPathRooted(path) ? path : Path.Combine(_env.ContentRootPath, path);

    private static readonly JsonSerializerOptions JsonOpts = new() {
        PropertyNameCaseInsensitive = true,
    };

    private readonly HttpClient _http;
    private readonly AiOptions _o;
    private readonly IWebHostEnvironment _env;
    private readonly ILogger<HttpAiService> _log;
}

