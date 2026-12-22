namespace PBL6.Dtos;

public class ScanImageDto {
    public ScanImageDto() {}

    public ScanImageDto(Models.ScanImage s)
    {
        Id = s.Id;
    }

    public int Id {get; set;}
}

