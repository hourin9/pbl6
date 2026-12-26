namespace PBL6.Dtos;

public class AlertDto {
    public AlertDto(Models.Alert a)
    {
        Id = a.Id;
        CaseId = a.CaseId;
        SentAt = a.SentAt;
    }

    public int Id {get; set;}
    public int CaseId {get; set;}
    public DateTime SentAt {get; set;}
}
