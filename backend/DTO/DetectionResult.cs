namespace PBL6.Dtos;

public class DetectionResultDto {
    public DetectionResultDto() {}

    public DetectionResultDto(Models.DetectionResult a)
    {
        HasHemorrhage = a.HasHemorrhage;
        HemorrhageType = a.HemorrhageType;
        Location = a.Location;

        Volume = a.Volume;
        Confidence = a.Confidence;

        ScanImageId = a.ScanImageId;
        HasHeatmap = a.HeatmapPath != null;

        Epidural = a.Epidural;
        Intraparenchymal = a.Intraparenchymal;
        Intraventricular = a.Intraventricular;
        Subarachnoid = a.Subarachnoid;
        Subdural = a.Subdural;

        Boxes = a.Boxes.Select(b => new BoundingBoxDto(b)).ToList();

        CreatedAt = a.CreatedAt;
    }

    public bool HasHemorrhage {get; set;}
    public string? HemorrhageType {get; set;}
    public string? Location {get; set;}

    // MM3
    public float? Volume {get; set;}

    public float Confidence {get; set;}

    public int ScanImageId {get; set;}
    public bool HasHeatmap {get; set;}

    public float? Epidural {get; set;}
    public float? Intraparenchymal {get; set;}
    public float? Intraventricular {get; set;}
    public float? Subarachnoid {get; set;}
    public float? Subdural {get; set;}

    public List<BoundingBoxDto> Boxes {get; set;} = new();

    public DateTime CreatedAt {get; set;}
}

