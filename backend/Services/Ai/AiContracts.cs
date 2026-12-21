using System.Text.Json.Serialization;

namespace PBL6.Services.Ai;

// Mirrors ai-backend-contract.md (schema_version 1.0). Unknown fields are ignored.

public class PredictResponse {
    [JsonPropertyName("schema_version")] public string? SchemaVersion {get; set;}
    [JsonPropertyName("case_id")] public string? CaseId {get; set;}
    [JsonPropertyName("status")] public string? Status {get; set;}
    [JsonPropertyName("n_slices")] public int NSlices {get; set;}
    [JsonPropertyName("slices")] public List<SliceResult> Slices {get; set;} = new();
    [JsonPropertyName("case_scores")] public Dictionary<string, double> CaseScores {get; set;} = new();
    [JsonPropertyName("warnings")] public List<string> Warnings {get; set;} = new();
    [JsonPropertyName("inference_ms")] public int? InferenceMs {get; set;}
}

public class SliceResult {
    [JsonPropertyName("scan_image_id")] public string ScanImageId {get; set;} = String.Empty;
    [JsonPropertyName("slice_idx")] public int SliceIdx {get; set;}
    [JsonPropertyName("z_position")] public double? ZPosition {get; set;}
    [JsonPropertyName("probs")] public Dictionary<string, double> Probs {get; set;} = new();
    [JsonPropertyName("is_suspicious")] public bool IsSuspicious {get; set;}
    [JsonPropertyName("top_subtype")] public string? TopSubtype {get; set;}
    [JsonPropertyName("heatmap_path")] public string? HeatmapPath {get; set;}
}

public class AiErrorResponse {
    [JsonPropertyName("error")] public AiErrorBody? Error {get; set;}
}

public class AiErrorBody {
    [JsonPropertyName("code")] public string? Code {get; set;}
    [JsonPropertyName("message")] public string? Message {get; set;}
    [JsonPropertyName("scan_image_id")] public string? ScanImageId {get; set;}
}

// Do not retry: bad request, bad key, corrupt file, ...
public class AiPermanentException : Exception {
    public AiPermanentException(string code, string message) : base($"[{code}] {message}")
    {
        Code = code;
    }
    public string Code {get;}
}

// Worth retrying: model still loading, 5xx, network error, timeout.
public class AiTransientException : Exception {
    public AiTransientException(string code, string message, Exception? inner = null)
        : base($"[{code}] {message}", inner)
    {
        Code = code;
    }
    public string Code {get;}
}

