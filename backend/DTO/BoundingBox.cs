namespace PBL6.Dtos;

public class BoundingBoxDto {
    public BoundingBoxDto(Models.BoundingBox b)
    {
        Label = b.Label;
        Score = b.Score;
        X1 = b.X1;
        Y1 = b.Y1;
        X2 = b.X2;
        Y2 = b.Y2;
        Source = b.Source;
    }

    public string Label {get; set;}
    public float Score {get; set;}
    public float X1 {get; set;}
    public float Y1 {get; set;}
    public float X2 {get; set;}
    public float Y2 {get; set;}
    public string? Source {get; set;}
}
