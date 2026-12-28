using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

using PBL6.Hubs;
using PBL6.Services;
using PBL6.Services.Ai;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddScoped<ScanImageService>();

// AI server integration (see ai-backend-contract.md)
builder.Services.Configure<AiOptions>(builder.Configuration.GetSection(AiOptions.Section));
var aiOpts = builder.Configuration.GetSection(AiOptions.Section).Get<AiOptions>() ?? new AiOptions();
if (aiOpts.UseMock)
    builder.Services.AddScoped<IAiService, MockAiService>();
else
    builder.Services.AddHttpClient<IAiService, HttpAiService>(
        c => c.Timeout = TimeSpan.FromSeconds(aiOpts.TimeoutSeconds));
builder.Services.AddHostedService<AiWorker>();
builder.Services.AddSignalR();

// Add services to the container.
builder.Services.AddControllersWithViews()
    .AddJsonOptions(o =>
        o.JsonSerializerOptions.ReferenceHandler =
            System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.LoginPath = "/login";
    });

var connectionString = builder.Configuration
    .GetConnectionString("MariaDbConnection");

builder.Services.AddDbContext<AppDbContext>(opts =>
    opts.UseMySql(
        connectionString,
        ServerVersion.AutoDetect(connectionString)
    ));

builder.Services.AddCors(opt => {
    opt.AddPolicy("AllowAll", policy => {
        policy.AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod();
        });
    });

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();

using (var scope = app.Services.CreateScope()) {
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

    if (Environment.GetEnvironmentVariable("NUKE") == "1") {
        DbUtils.NukeRestart(db);
        DbUtils.FillReviewStatus(db);
        DbUtils.FillDefaultDepartments(db);
        DbUtils.FillDefaultAccounts(db);
        DbUtils.FillDefaultPatients(db);
    }
}

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment()) {
    app.UseExceptionHandler("/Home/Error");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseCors("AllowAll");

app.UseRouting();

app.UseAuthentication();
app.UseAuthorization();

app.MapStaticAssets();
app.MapHub<AlertHub>("/hubs/alerts");

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}")
    .WithStaticAssets();

app.Run();
