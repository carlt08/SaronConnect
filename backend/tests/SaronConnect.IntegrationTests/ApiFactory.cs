using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;

namespace SaronConnect.IntegrationTests;

/// <summary>
/// Starts the real API against an isolated, temporary SQLite database created through the EF Core migrations.
/// Settings are passed as environment variables because Program.cs reads them while registering services.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string AdminEmail = "admin@tests.local";
    public const string AdminPassword = "Admin-Password-2026";

    private readonly string _folder = Path.Combine(Path.GetTempPath(), $"saronconnect-tests-{Guid.NewGuid():N}");

    private readonly Dictionary<string, string> _settings;

    /// <summary>Emails are written here as .eml files instead of being sent.</summary>
    public string MailFolder => Path.Combine(_folder, "mail");

    public ApiFactory()
    {
        _settings = new()
        {
            ["Database__Provider"] = "Sqlite",
            ["Database__ConnectionString"] = $"Data Source={Path.Combine(_folder, "test.db")}",
            ["Database__ApplyMigrationsOnStartup"] = "true",
            ["InitialAdmin__Email"] = AdminEmail,
            ["InitialAdmin__Password"] = AdminPassword,
            ["FileUploads__StoragePath"] = Path.Combine(_folder, "uploads"),
            ["RateLimiting__CaseSubmissionPermitLimit"] = "1000",
            ["RateLimiting__TrackingPermitLimit"] = "1000",
            ["RateLimiting__AuthPermitLimit"] = "1000",
            ["Swagger__Enabled"] = "false",
            ["Notifications__DispatchIntervalSeconds"] = "1",
            ["Notifications__Email__Enabled"] = "true",
            ["Notifications__Email__Mode"] = "Pickup",
            ["Notifications__Email__PickupDirectory"] = MailFolder
        };
        foreach (var (key, value) in _settings)
        {
            Environment.SetEnvironmentVariable(key, value);
        }
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder) => builder.UseEnvironment("Testing");

    public ApiClient CreateApiClient() => new(CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost"),
        HandleCookies = true,
        AllowAutoRedirect = false
    }));

    public Task InitializeAsync() => Task.CompletedTask;

    async Task IAsyncLifetime.DisposeAsync()
    {
        await DisposeAsync();
        SqliteConnection.ClearAllPools();
        foreach (var key in _settings.Keys)
        {
            Environment.SetEnvironmentVariable(key, null);
        }
        try { Directory.Delete(_folder, recursive: true); } catch (IOException) { }
    }
}

[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<ApiFactory>
{
    public const string Name = "api";
}

/// <summary>An HTTP client that behaves like the Angular app: cookies plus the X-XSRF-TOKEN header.</summary>
public sealed class ApiClient(HttpClient http)
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower) }
    };

    public HttpClient Http { get; } = http;

    public async Task RefreshCsrfAsync()
    {
        var response = await Http.GetAsync("/api/auth/csrf-token");
        response.EnsureSuccessStatusCode();
        var cookie = response.Headers.GetValues("Set-Cookie").First(c => c.StartsWith("XSRF-TOKEN=", StringComparison.Ordinal));
        var token = Uri.UnescapeDataString(cookie.Split(';')[0]["XSRF-TOKEN=".Length..]);
        Http.DefaultRequestHeaders.Remove("X-XSRF-TOKEN");
        Http.DefaultRequestHeaders.Add("X-XSRF-TOKEN", token);
    }

    public async Task LoginAsync(string email, string password)
    {
        await RefreshCsrfAsync();
        var response = await Http.PostAsJsonAsync("/api/auth/login", new { email, password });
        response.EnsureSuccessStatusCode();
        // The CSRF token is bound to the user, so a new one is needed after signing in.
        await RefreshCsrfAsync();
    }

    public Task<HttpResponseMessage> PostAsync(string url, object body) => Http.PostAsJsonAsync(url, body, Json);
    public Task<HttpResponseMessage> PutAsync(string url, object body) => Http.PutAsJsonAsync(url, body, Json);
    public Task<HttpResponseMessage> PatchAsync(string url, object body) => Http.PatchAsJsonAsync(url, body, Json);
    public Task<HttpResponseMessage> GetAsync(string url) => Http.GetAsync(url);

    public async Task<JsonElement> ReadAsync(HttpResponseMessage response)
    {
        var text = await response.Content.ReadAsStringAsync();
        Assert.True(response.IsSuccessStatusCode, $"{(int)response.StatusCode} {response.RequestMessage?.RequestUri}: {text}");
        return text.Length == 0 ? default : JsonDocument.Parse(text).RootElement.Clone();
    }

    public async Task<JsonElement> GetJsonAsync(string url) => await ReadAsync(await GetAsync(url));
}
