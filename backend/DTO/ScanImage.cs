namespace PBL6.Dtos;

public class ScanImageDto {
    public ScanImageDto() {}

    public ScanImageDto(Models.ScanImage s)
    {
        Id = s.Id;
        Result = s.Result == null ? null : new DetectionResultDto(s.Result);
    }

    public int Id {get; set;}
    public DetectionResultDto? Result {get; set;}
}

