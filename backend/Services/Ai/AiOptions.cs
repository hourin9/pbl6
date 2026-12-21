namespace PBL6.Services.Ai;

public class AiOptions {
    public const string Section = "AiService";

    // true: use MockAiService (no GPU server needed), false: call the real server.
    public bool UseMock {get; set;} = true;

    public string BaseUrl {get; set;} = String.Empty;
    public string ApiKey {get; set;} = String.Empty;
    public int TimeoutSeconds {get; set;} = 180;
    public int MaxRetries {get; set;} = 2;

    // Downloaded heatmap PNGs go here. Relative paths resolve against the
    // content root. Keep this OUTSIDE wwwroot.
    public string HeatmapDirectory {get; set;} = "data/heatmaps";

    public int PollSeconds {get; set;} = 5;

    public Dictionary<string, double> Thresholds {get; set;} = new() {
        ["epidural"] = 0.95,
        ["intraparenchymal"] = 0.95,
        ["intraventricular"] = 0.95,
        ["subarachnoid"] = 0.95,
        ["subdural"] = 0.95,
        ["any"] = 0.98,
    };
}

