namespace PBL6.Models;

public class BoundingBox {
    public int Id {get; set;}

    public int DetectionResultId {get; set;}

    public required string Label {get; set;}
    public float Score {get; set;}

    // Fractions of the image (0..1), so they work at any display size
    public float X1 {get; set;}
    public float Y1 {get; set;}
    public float X2 {get; set;}
    public float Y2 {get; set;}

    // "cam_approx": estimated from the heatmap, not a trained detector
    public string? Source {get; set;}
}
