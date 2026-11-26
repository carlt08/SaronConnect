using SaronConnect.Domain.Common;
using SaronConnect.Domain.Entities;
using SaronConnect.Domain.Enums;

namespace SaronConnect.UnitTests;

public class CaseDomainTests
{
    private static readonly DateTime Now = new(2026, 3, 15, 10, 0, 0, DateTimeKind.Utc);
    private static readonly Actor Councillor = new("councillor-1", "Cllr Test");

    public static Case NewCase(string ward = "Saron", string? residentId = null, string phone = "071 555 0101")
    {
        var c = Case.Submit(new NewCaseDetails(CaseCategory.RoadsPotholes, "Pothole on Main Road", "A deep pothole near the school entrance.",
            "Main Road, Saron", null, null, ward, residentId, "Thandi Resident", phone, null, ContactMethod.Whatsapp, "2026-01"), Now);
        c.AssignReference(2026, 1001);
        return c;
    }

    [Fact]
    public void Submit_starts_as_received_with_a_public_update_and_activity()
    {
        var c = NewCase();

        Assert.Equal("SC-2026-1001", c.ReferenceNumber);
        Assert.Equal(CaseStatus.Received, c.Status);
        Assert.Equal(CasePriority.Medium, c.Priority);
        Assert.Single(c.Updates);
        Assert.Contains("not an official municipal service ticket", c.Updates.Single().Message);
        Assert.Single(c.Activities);
        Assert.Equal(Now, c.ConsentGivenDate);
    }

    [Fact]
    public void Municipal_reference_recorded_status_requires_a_reference()
    {
        var c = NewCase();

        var error = Assert.Throws<DomainException>(() => c.ChangeStatus(CaseStatus.MunicipalRefRecorded, null, Councillor, Now));
        Assert.Contains("municipal reference", error.Message);
        Assert.Equal(CaseStatus.Received, c.Status);
    }

    [Fact]
    public void Recording_a_reference_advances_early_statuses_and_keeps_references_separate()
    {
        var c = NewCase();

        c.RecordMunicipalReference("DM-12345", "Crew scheduled", Councillor, Now);

        Assert.Equal(CaseStatus.MunicipalRefRecorded, c.Status);
        Assert.Equal("DM-12345", c.MunicipalReferenceNumber);
        Assert.Equal("SC-2026-1001", c.ReferenceNumber);
        Assert.Equal("Crew scheduled", c.MunicipalFeedback);
    }

    [Fact]
    public void Recording_a_reference_does_not_move_a_case_that_is_already_in_progress()
    {
        var c = NewCase();
        c.ChangeStatus(CaseStatus.InProgress, null, Councillor, Now);

        c.RecordMunicipalReference("DM-1", null, Councillor, Now);

        Assert.Equal(CaseStatus.InProgress, c.Status);
    }

    [Theory]
    [InlineData("")]
    [InlineData("<script>")]
    [InlineData("-starts-with-dash")]
    public void Invalid_municipal_references_are_rejected(string reference)
    {
        var c = NewCase();
        Assert.Throws<DomainException>(() => c.RecordMunicipalReference(reference, null, Councillor, Now));
    }

    [Fact]
    public void Resolving_sets_the_resolved_date_and_reopening_clears_it_but_keeps_history()
    {
        var c = NewCase();
        c.ChangeStatus(CaseStatus.Resolved, null, Councillor, Now);
        Assert.Equal(Now, c.ResolvedDate);

        c.ChangeStatus(CaseStatus.AwaitingReview, "Reopened", Councillor, Now.AddDays(1));

        Assert.Null(c.ResolvedDate);
        Assert.Equal(3, c.Updates.Count);
        Assert.Equal(3, c.Activities.Count);
    }

    [Fact]
    public void Updates_and_notes_record_who_created_them()
    {
        var c = NewCase();

        var update = c.AddPublicUpdate("We have contacted the municipality.", Councillor, Now);
        var note = c.AddInternalNote("Resident is elderly; call in the morning.", Councillor, Now);

        Assert.Equal("councillor-1", update.CreatedByUserId);
        Assert.True(update.IsPublic);
        Assert.Equal("Cllr Test", note.CreatedByName);
    }

    [Theory]
    [InlineData("071 555 0101", true)]
    [InlineData("+27 71 555 0101", true)]
    [InlineData("0715550101", true)]
    [InlineData("071 555 0102", false)]
    [InlineData("", false)]
    public void Phone_verification_normalises_numbers(string phone, bool expected)
    {
        Assert.Equal(expected, NewCase().MatchesResidentPhone(phone));
    }
}

public class ProjectAndAnnouncementTests
{
    private static readonly DateTime Now = new(2026, 3, 15, 10, 0, 0, DateTimeKind.Utc);

    private static ProjectDetails Details(int progress = 10, int endOffsetDays = 90) => new(
        "New community hall", "A new hall for meetings and events in Saron.", "Saron", ProjectCategory.CommunityFacilities,
        ProjectStatus.InProgress, progress, new DateOnly(2026, 1, 1), new DateOnly(2026, 1, 1).AddDays(endOffsetDays), "assets/x.svg");

    [Theory]
    [InlineData(-1, 90)]
    [InlineData(101, 90)]
    [InlineData(50, -1)]
    public void Invalid_project_details_are_rejected(int progress, int endOffsetDays)
    {
        Assert.Throws<DomainException>(() => Project.Create(Details(progress, endOffsetDays), Now));
    }

    [Fact]
    public void Completing_a_milestone_records_the_date_and_reopening_clears_it()
    {
        var project = Project.Create(Details(), Now);
        var milestone = project.AddMilestone("Foundations", null, new DateOnly(2026, 2, 1), Now);

        project.SetMilestoneStatus(milestone.Id, MilestoneStatus.Completed, new DateOnly(2026, 2, 3), Now);
        Assert.Equal(new DateOnly(2026, 2, 3), milestone.CompletedDate);

        project.SetMilestoneStatus(milestone.Id, MilestoneStatus.Planned, new DateOnly(2026, 2, 4), Now);
        Assert.Null(milestone.CompletedDate);
    }

    [Fact]
    public void Announcements_are_active_only_when_published_and_not_expired()
    {
        var details = new AnnouncementDetails("Water outage", "Short outage on Friday.", "Water will be off from 9am to 1pm on Friday.",
            AnnouncementCategory.ServiceInterruption, AnnouncementPriority.Important, new DateOnly(2026, 3, 20), null);
        var draft = Announcement.Create(details, publish: false, Now);

        Assert.False(draft.IsActive(new DateOnly(2026, 3, 15)));

        draft.SetPublished(true, Now);
        Assert.True(draft.IsActive(new DateOnly(2026, 3, 20)));
        Assert.False(draft.IsActive(new DateOnly(2026, 3, 21)));
    }
}
