using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using PBL6.Hubs;
using PBL6.Models;

namespace PBL6.Services.Ai;

// Uses the Cases table as the queue:
//   Pending -> Processing -> Done | Failed
// One case at a time (one GPU). Assumes a single backend instance.
public class AiWorker : BackgroundService {
    public AiWorker(
        IServiceScopeFactory scopes,
        IOptions<AiOptions> opts,
        ILogger<AiWorker> log,
        IHubContext<AlertHub> hub)
    {
        _scopes = scopes;
        _o = opts.Value;
        _log = log;
        _hub = hub;
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        try {
            // Nothing can be in flight right after a (re)start, so any case still
            // marked Processing was interrupted by a crash or shutdown.
            await RequeueProcessingAsync(ct);
        }
        catch (Exception ex) when (!ct.IsCancellationRequested) {
            _log.LogError(ex, "Could not re-queue interrupted cases at startup");
        }

        while (!ct.IsCancellationRequested) {
            try {
                bool worked = await ProcessNextAsync(ct);
                if (!worked)
                    await Task.Delay(TimeSpan.FromSeconds(_o.PollSeconds), ct);
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) {
                break;
            }
            catch (Exception ex) {
                _log.LogError(ex, "AI worker loop error");
                try { await Task.Delay(TimeSpan.FromSeconds(10), ct); }
                catch (OperationCanceledException) { break; }
            }
        }
    }

    // Returns false when the queue is empty.
    private async Task<bool> ProcessNextAsync(CancellationToken ct)
    {
        using var scope = _scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var ai = scope.ServiceProvider.GetRequiredService<IAiService>();

        int pending = StatusIds.Pending.Id;
        int processing = StatusIds.Processing.Id;
        int done = StatusIds.Done.Id;

        int? next = await db.Cases
            .Where(c => c.StatusId == pending)
            .OrderBy(c => c.CreatedAt)
            .Select(c => (int?)c.Id)
            .FirstOrDefaultAsync(ct);
        if (next == null) return false;
        int caseId = next.Value;

        // Atomic claim: only succeeds if the case is still Pending.
        int claimed = await db.Cases
            .Where(c => c.Id == caseId && c.StatusId == pending)
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.StatusId, processing), ct);
        if (claimed == 0) return true; // someone else took it, look again

        _log.LogInformation("Case {CaseId}: processing", caseId);

        try {
            var c = await db.Cases.Include(x => x.Images).FirstAsync(x => x.Id == caseId, ct);

            // The (slow) AI call happens with no DB transaction open.
            var result = await ai.PredictAsync(c, ct);
            var mapped = AiResultMapper.Map(c, result, _o, _log);

            await using var tx = await db.Database.BeginTransactionAsync(ct);

            // Re-runs (Failed -> Pending again) must not collide with old results.
            await db.DetectionResults
                .Where(r => r.ScanImage!.CaseId == caseId)
                .ExecuteDeleteAsync(ct);

            db.DetectionResults.AddRange(mapped.Results);
            c.PriorityLevel = mapped.PriorityLevel;
            c.StatusId = done;

            var alerted = new List<int>();
            if (mapped.PriorityLevel == AiResultMapper.PriorityUrgent) {
                // On-shift doctors who have not been alerted about this case yet
                alerted = await db.Users
                    .Where(u => u.OnShift && !u.IsAdmin
                        && !db.Alerts.Any(a => a.CaseId == caseId && a.SentToId == u.Id))
                    .Select(u => u.Id)
                    .ToListAsync(ct);

                db.Alerts.AddRange(alerted.Select(userId => new Alert {
                    CaseId = caseId,
                    SentToId = userId,
                    SentAt = DateTime.UtcNow,
                }));
            }

            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);

            _log.LogInformation("Case {CaseId}: done, {N} results, priority {P}",
                caseId, mapped.Results.Count, mapped.PriorityLevel);

            await NotifyAsync(caseId, alerted, ct);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) {
            // App is shutting down: put the case back so it is retried on next start.
            await SetStatusAsync(db, caseId, pending);
            throw;
        }
        catch (Exception ex) {
            // The reason is only logged (there is no ErrorMessage column).
            _log.LogError(ex, "Case {CaseId}: failed", caseId);
            await SetStatusAsync(db, caseId, StatusIds.Failed.Id);
        }

        return true;
    }

    // The alerts are already saved, so a failed push must not fail the case.
    private async Task NotifyAsync(int caseId, List<int> userIds, CancellationToken ct)
    {
        if (userIds.Count == 0) return;

        try {
            await _hub.Clients
                .Users(userIds.Select(id => id.ToString()).ToList())
                .SendAsync("NewAlert", new { caseId }, ct);
        }
        catch (Exception ex) {
            _log.LogWarning(ex, "Case {CaseId}: could not push alert", caseId);
        }
    }

    private static Task<int> SetStatusAsync(AppDbContext db, int caseId, int status)
        => db.Cases
            .Where(c => c.Id == caseId)
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.StatusId, status), CancellationToken.None);

    private async Task RequeueProcessingAsync(CancellationToken ct)
    {
        using var scope = _scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        int pending = StatusIds.Pending.Id;
        int processing = StatusIds.Processing.Id;

        int n = await db.Cases
            .Where(c => c.StatusId == processing)
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.StatusId, pending), ct);

        if (n > 0)
            _log.LogWarning("Re-queued {N} case(s) that were interrupted while Processing", n);
    }

    private readonly IServiceScopeFactory _scopes;
    private readonly AiOptions _o;
    private readonly ILogger<AiWorker> _log;
    private readonly IHubContext<AlertHub> _hub;
}

