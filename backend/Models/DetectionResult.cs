namespace PBL6.Models;

public class DetectionResult {
    public int Id {get; set;}

    public required int ScanImageId {get; set;}
    public ScanImage? ScanImage {get; set;}

    public required bool HasHemorrhage {get; set;}
    public string? HemorrhageType {get; set;}
    public string? Location {get; set;}

    // MM3
    public float? Volume {get; set;}

    public required float Confidence {get; set;}
    public string? HeatmapPath {get; set;}

    public DateTime CreatedAt {get; set;} = DateTime.UtcNow;
}

