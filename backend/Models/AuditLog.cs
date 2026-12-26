namespace PBL6.Models;

public class AuditLog {
    public int Id {get; set;}

    public required int UserId {get; set;}
    public User? User {get; set;}

    public required string Action {get; set;}
    public DateTime CreatedAt {get; set;} = DateTime.Now;
}

