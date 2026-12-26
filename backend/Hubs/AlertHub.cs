using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace PBL6.Hubs;

// Server-to-client only: the backend sends "NewAlert" through IHubContext.
[Authorize]
public class AlertHub : Hub { }
