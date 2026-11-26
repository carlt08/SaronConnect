using System.Net;
using System.Text.Json;

namespace SaronConnect.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class ApiTests(ApiFactory factory)
{
    private const string ResidentPhone = "071 555 0199";

    private static object NewCase(string title = "Burst pipe on Church Street") => new
    {
        category = "water-sanitation",
        title,
        description = "Water has been running down the street since this morning.",
        location = "Church Street, Saron",
        consentGiven = true,
        resident = new { fullName = "Integration Resident", phone = ResidentPhone, preferredContact = "whatsapp" }
    };

    private async Task<ApiClient> AnonymousAsync()
    {
        var client = factory.CreateApiClient();
        await client.RefreshCsrfAsync();
        return client;
    }

    private async Task<ApiClient> AdminAsync()
    {
        var client = factory.CreateApiClient();
        await client.LoginAsync(ApiFactory.AdminEmail, ApiFactory.AdminPassword);
        return client;
    }

    /// <summary>Creates a user through the administrator API and returns a client signed in as that user.</summary>
    private async Task<ApiClient> UserAsync(string role, string? ward = null)
    {
        var email = $"{role.ToLowerInvariant()}-{Guid.NewGuid():N}@tests.local";
        const string password = "User-Password-2026";
        var admin = await AdminAsync();
        await admin.ReadAsync(await admin.PostAsync("/api/users", new { email, fullName = $"Test {role}", ward, role, password }));

        var client = factory.CreateApiClient();
        await client.LoginAsync(email, password);
        return client;
    }

    private static async Task<string> SubmitAsync(ApiClient client, string title = "Burst pipe on Church Street")
    {
        var created = await client.ReadAsync(await client.PostAsync("/api/cases", NewCase(title)));
        return created.GetProperty("reference").GetString()!;
    }

    private static async Task<string> CaseIdAsync(ApiClient staff, string reference)
    {
        var list = await staff.GetJsonAsync($"/api/cases?q={reference}");
        return list.GetProperty("items")[0].GetProperty("id").GetString()!;
    }

    [Fact]
    public async Task Health_endpoint_reports_healthy()
    {
        var response = await factory.CreateApiClient().GetAsync("/api/health");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Anonymous_reports_get_unique_saronconnect_references()
    {
        var client = await AnonymousAsync();

        var first = await SubmitAsync(client);
        var second = await SubmitAsync(client);

        Assert.Matches(@"^SC-\d{4}-\d{4,}$", first);
        Assert.NotEqual(first, second);
    }

    [Fact]
    public async Task State_changing_requests_without_a_csrf_token_are_rejected()
    {
        var client = factory.CreateApiClient();
        var response = await client.PostAsync("/api/cases", NewCase());
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("CSRF", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Tracking_needs_the_phone_number_and_never_returns_private_data()
    {
        var anonymous = await AnonymousAsync();
        var reference = await SubmitAsync(anonymous);
        var admin = await AdminAsync();
        var id = await CaseIdAsync(admin, reference);
        await admin.ReadAsync(await admin.PostAsync($"/api/cases/{id}/notes", new { note = "PRIVATE NOTE: do not share" }));
        await admin.ReadAsync(await admin.PostAsync($"/api/cases/{id}/updates", new { message = "We have contacted the municipality." }));

        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.GetAsync($"/api/cases/track/{reference}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.PostAsync($"/api/cases/track/{reference}", new { phone = "082 000 0000" })).StatusCode);

        var response = await anonymous.PostAsync($"/api/cases/track/{reference}", new { phone = "+27 71 555 0199" });
        var body = await response.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("We have contacted the municipality.", body);
        Assert.DoesNotContain("PRIVATE NOTE", body);
        Assert.DoesNotContain("Integration Resident", body);
        Assert.DoesNotContain(ResidentPhone, body);
        Assert.DoesNotContain("\"notes\"", body);
        Assert.DoesNotContain("\"activity\"", body);
    }

    [Fact]
    public async Task Staff_endpoints_require_the_right_role()
    {
        var anonymous = await AnonymousAsync();
        var resident = await UserAsync("Resident");
        var councillor = await UserAsync("Councillor", "Saron");

        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync("/api/cases")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await resident.GetAsync("/api/cases")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await resident.GetAsync("/api/dashboard/summary")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await resident.GetAsync("/api/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await councillor.GetAsync("/api/users")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await councillor.GetAsync("/api/cases")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await (await AdminAsync()).GetAsync("/api/users")).StatusCode);
    }

    [Fact]
    public async Task Login_rejects_wrong_passwords_and_me_returns_the_signed_in_user()
    {
        var client = factory.CreateApiClient();
        await client.RefreshCsrfAsync();
        var failed = await client.PostAsync("/api/auth/login", new { email = ApiFactory.AdminEmail, password = "wrong-password" });
        Assert.Equal(HttpStatusCode.Unauthorized, failed.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);

        await client.LoginAsync(ApiFactory.AdminEmail, ApiFactory.AdminPassword);
        var me = await client.GetJsonAsync("/api/auth/me");
        Assert.Equal("Administrator", me.GetProperty("role").GetString());

        await client.ReadAsync(await client.PostAsync("/api/auth/logout", new { }));
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task Councillor_manages_cases_in_their_ward_only()
    {
        var reference = await SubmitAsync(await AnonymousAsync());
        var councillor = await UserAsync("Councillor", "Saron");
        var otherWard = await UserAsync("Councillor", "Paarl East");
        var id = await CaseIdAsync(councillor, reference);

        Assert.Equal(HttpStatusCode.NotFound, (await otherWard.GetAsync($"/api/cases/{id}")).StatusCode);
        Assert.Equal(0, (await otherWard.GetJsonAsync("/api/cases")).GetProperty("total").GetInt32());

        var refused = await councillor.PatchAsync($"/api/cases/{id}/status", new { status = "municipal-ref-recorded" });
        Assert.Equal(HttpStatusCode.BadRequest, refused.StatusCode);

        var recorded = await councillor.ReadAsync(await councillor.PostAsync($"/api/cases/{id}/municipal-reference",
            new { municipalReference = "DM-2026-555", feedback = "Logged with the call centre" }));
        Assert.Equal("municipal-ref-recorded", recorded.GetProperty("status").GetString());
        Assert.Equal("DM-2026-555", recorded.GetProperty("municipalReference").GetString());
        Assert.Equal(reference, recorded.GetProperty("reference").GetString());

        var progressed = await councillor.ReadAsync(await councillor.PatchAsync($"/api/cases/{id}/status",
            new { status = "resolved", message = "Pipe repaired." }));
        Assert.Equal("resolved", progressed.GetProperty("status").GetString());
        Assert.EndsWith("Z", progressed.GetProperty("resolvedAt").GetString());

        var note = await councillor.ReadAsync(await councillor.PostAsync($"/api/cases/{id}/notes", new { note = "Checked on site." }));
        Assert.Equal("Test Councillor", note.GetProperty("author").GetString());
        Assert.Equal(1, (await councillor.GetJsonAsync($"/api/cases/{id}/notes")).GetArrayLength());

        Assert.Equal(HttpStatusCode.Forbidden, (await councillor.Http.DeleteAsync($"/api/cases/{id}")).StatusCode);
    }

    [Fact]
    public async Task Residents_can_only_track_their_own_cases_without_the_phone_number()
    {
        var owner = await UserAsync("Resident");
        var someoneElse = await UserAsync("Resident");
        var reference = await SubmitAsync(owner, "Owner's own report");

        Assert.Equal(HttpStatusCode.OK, (await owner.GetAsync($"/api/cases/track/{reference}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await someoneElse.GetAsync($"/api/cases/track/{reference}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await owner.GetAsync("/api/cases")).StatusCode);
    }

    [Fact]
    public async Task Residents_who_prefer_email_receive_a_confirmation_and_updates()
    {
        var anonymous = await AnonymousAsync();
        var email = $"resident-{Guid.NewGuid():N}@example.org";
        var created = await anonymous.ReadAsync(await anonymous.PostAsync("/api/cases", new
        {
            category = "roads-potholes",
            title = "Pothole outside the school",
            description = "A deep pothole has opened outside the primary school gate.",
            location = "School Street, Saron",
            consentGiven = true,
            resident = new { fullName = "Email Resident", phone = "071 555 0177", email, preferredContact = "email" }
        }));
        var reference = created.GetProperty("reference").GetString()!;
        var admin = await AdminAsync();
        var id = await CaseIdAsync(admin, reference);
        await admin.ReadAsync(await admin.PostAsync($"/api/cases/{id}/updates", new { message = "A road crew is booked for Monday." }));
        await admin.ReadAsync(await admin.PostAsync($"/api/cases/{id}/notes", new { note = "PRIVATE: call the school first" }));

        var mails = await WaitForMailAsync(email, expected: 2);

        Assert.Contains(mails, m => m.Contains($"Subject: Your SaronConnect request {reference} has been received"));
        Assert.Contains(mails, m => m.Contains("A road crew is booked for Monday."));
        Assert.DoesNotContain(mails, m => m.Contains("PRIVATE"));
    }

    private async Task<List<string>> WaitForMailAsync(string recipient, int expected)
    {
        for (var i = 0; i < 40; i++)
        {
            if (Directory.Exists(factory.MailFolder))
            {
                var mails = Directory.GetFiles(factory.MailFolder, "*.eml")
                    .Select(File.ReadAllText)
                    .Where(m => m.Contains(recipient))
                    .ToList();
                if (mails.Count >= expected) return mails;
            }
            await Task.Delay(500);
        }
        Assert.Fail($"Expected {expected} emails to {recipient}.");
        return [];
    }

    [Fact]
    public async Task Validation_errors_use_problem_details()
    {
        var client = await AnonymousAsync();
        var response = await client.PostAsync("/api/cases", new { title = "x", consentGiven = false, resident = new { fullName = "A", phone = "1" } });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        var errors = problem.GetProperty("errors");
        Assert.True(errors.TryGetProperty("consentGiven", out _));
        Assert.True(errors.TryGetProperty("resident.phone", out _));
    }

    [Fact]
    public async Task Projects_can_be_created_updated_and_read_publicly()
    {
        var councillor = await UserAsync("Councillor", "Saron");
        var project = new
        {
            title = "Saron sports field upgrade",
            description = "New lighting and drainage for the main sports field.",
            location = "Saron sports grounds",
            category = "community-facilities",
            status = "in-progress",
            progress = 20,
            startDate = "2026-02-01",
            expectedCompletion = "2026-12-01",
            imageUrl = "assets/images/development/sports.svg"
        };

        var created = await councillor.ReadAsync(await councillor.PostAsync("/api/projects", project));
        var id = created.GetProperty("id").GetString();
        await councillor.ReadAsync(await councillor.PutAsync($"/api/projects/{id}", project with { progress = 60 }));
        var withMilestone = await councillor.ReadAsync(await councillor.PostAsync($"/api/projects/{id}/milestones",
            new { title = "Lights installed", targetDate = "2026-06-01" }));
        Assert.Equal(1, withMilestone.GetProperty("milestones").GetArrayLength());

        var publicView = await factory.CreateApiClient().GetJsonAsync($"/api/projects/{id}");
        Assert.Equal(60, publicView.GetProperty("progress").GetInt32());

        var bad = await councillor.PostAsync("/api/projects", project with { imageUrl = "javascript:alert(1)" });
        Assert.Equal(HttpStatusCode.BadRequest, bad.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await (await AnonymousAsync()).PostAsync("/api/projects", project)).StatusCode);
    }

    [Fact]
    public async Task Announcements_are_only_public_once_published()
    {
        var admin = await AdminAsync();
        var draft = await admin.ReadAsync(await admin.PostAsync("/api/announcements", new
        {
            title = "Ward meeting on Thursday",
            category = "meeting",
            priority = "important",
            summary = "Join the ward committee meeting.",
            body = "The ward committee meets at the community hall at 18:00.",
            publish = false
        }));
        var id = draft.GetProperty("id").GetString();
        var anonymous = factory.CreateApiClient();

        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.GetAsync($"/api/announcements/{id}")).StatusCode);
        Assert.DoesNotContain(id!, await (await anonymous.GetAsync("/api/announcements")).Content.ReadAsStringAsync());

        await admin.ReadAsync(await admin.PatchAsync($"/api/announcements/{id}/publish", new { published = true }));
        Assert.Equal(HttpStatusCode.OK, (await anonymous.GetAsync($"/api/announcements/{id}")).StatusCode);
    }

    [Fact]
    public async Task Dashboard_figures_reflect_the_database()
    {
        var admin = await AdminAsync();
        var before = (await admin.GetJsonAsync("/api/dashboard/summary")).GetProperty("totalCases").GetInt32();

        await SubmitAsync(await AnonymousAsync());

        var summary = await admin.GetJsonAsync("/api/dashboard/summary");
        Assert.Equal(before + 1, summary.GetProperty("totalCases").GetInt32());
        Assert.Equal(9, summary.GetProperty("byStatus").GetArrayLength());
        Assert.Equal(6, (await admin.GetJsonAsync("/api/dashboard/reports")).GetProperty("monthlyTrend").GetArrayLength());
    }

    [Fact]
    public async Task Turning_off_councillor_assistance_blocks_new_reports()
    {
        var admin = await AdminAsync();
        var original = await admin.GetJsonAsync("/api/settings");
        var url = original.GetProperty("municipalReportingUrl").GetString();
        var councillor = await UserAsync("Councillor", "Saron");

        Assert.Equal(HttpStatusCode.Forbidden,
            (await councillor.PutAsync("/api/settings", new { municipalReportingUrl = url, councillorAssistanceEnabled = false })).StatusCode);

        await admin.ReadAsync(await admin.PutAsync("/api/settings", new { municipalReportingUrl = url, councillorAssistanceEnabled = false }));
        try
        {
            var response = await (await AnonymousAsync()).PostAsync("/api/cases", NewCase());
            Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        }
        finally
        {
            await admin.ReadAsync(await admin.PutAsync("/api/settings", new { municipalReportingUrl = url, councillorAssistanceEnabled = true }));
        }
    }

    [Fact]
    public async Task Disabled_users_cannot_sign_in_and_the_last_administrator_is_protected()
    {
        var admin = await AdminAsync();
        var email = $"disabled-{Guid.NewGuid():N}@tests.local";
        var user = await admin.ReadAsync(await admin.PostAsync("/api/users",
            new { email, fullName = "To Disable", role = "Resident", password = "User-Password-2026" }));
        await admin.ReadAsync(await admin.PatchAsync($"/api/users/{user.GetProperty("id").GetString()}/status", new { status = "disabled" }));

        var client = factory.CreateApiClient();
        await client.RefreshCsrfAsync();
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await client.PostAsync("/api/auth/login", new { email, password = "User-Password-2026" })).StatusCode);

        var me = await admin.GetJsonAsync("/api/auth/me");
        var selfDisable = await admin.PatchAsync($"/api/users/{me.GetProperty("id").GetString()}/status", new { status = "disabled" });
        Assert.Equal(HttpStatusCode.Conflict, selfDisable.StatusCode);
    }
}
