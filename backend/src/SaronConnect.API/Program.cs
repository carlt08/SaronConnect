using SaronConnect.API.Extensions;
using SaronConnect.Application;
using SaronConnect.Infrastructure;
using SaronConnect.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration, builder.Environment)
    .AddApi()
    .AddApiSecurity(builder.Configuration)
    .AddApiDocumentation();

var app = builder.Build();

await app.Services.InitialiseDatabaseAsync(applyMigrations: app.Configuration.GetValue("Database:ApplyMigrationsOnStartup", false));

app.UseApiPipeline();
await app.RunAsync();

// Exposed so the integration tests can start the API with WebApplicationFactory.
public partial class Program;
