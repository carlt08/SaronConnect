using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Announcements;
using SaronConnect.Application.DTOs.Auth;
using SaronConnect.Application.DTOs.Cases;
using SaronConnect.Application.DTOs.Dashboard;
using SaronConnect.Application.DTOs.Projects;
using SaronConnect.Application.DTOs.Settings;
using SaronConnect.Application.DTOs.Users;

namespace SaronConnect.Application.Interfaces.Services;

public interface ICaseService
{
    Task<CaseSubmissionResponse> SubmitAsync(CreateCaseRequest request, CancellationToken cancellationToken);
    Task<PagedResult<CaseSummaryResponse>> ListAsync(CaseListQuery query, CancellationToken cancellationToken);
    Task<CaseResponse> GetAsync(Guid id, CancellationToken cancellationToken);
    Task<CaseResponse> UpdateAsync(Guid id, UpdateCaseRequest request, CancellationToken cancellationToken);
    Task<CaseResponse> ChangeStatusAsync(Guid id, ChangeCaseStatusRequest request, CancellationToken cancellationToken);
    Task<CaseUpdateResponse> AddUpdateAsync(Guid id, CaseUpdateRequest request, CancellationToken cancellationToken);
    Task<IReadOnlyList<CaseUpdateResponse>> GetUpdatesAsync(Guid id, CancellationToken cancellationToken);
    Task<CaseNoteResponse> AddNoteAsync(Guid id, CaseNoteRequest request, CancellationToken cancellationToken);
    Task<IReadOnlyList<CaseNoteResponse>> GetNotesAsync(Guid id, CancellationToken cancellationToken);
    Task<CaseResponse> RecordMunicipalReferenceAsync(Guid id, MunicipalReferenceRequest request, CancellationToken cancellationToken);
    /// <summary>Returns null when the case does not exist or the caller cannot prove ownership.</summary>
    Task<PublicCaseResponse?> TrackAsync(string referenceNumber, string? phone, CancellationToken cancellationToken);
    Task DeleteAsync(Guid id, CancellationToken cancellationToken);
    Task<AttachmentContent> GetAttachmentAsync(Guid caseId, Guid attachmentId, CancellationToken cancellationToken);
    Task<PublicStatisticsResponse> GetPublicStatisticsAsync(CancellationToken cancellationToken);
    Task<IReadOnlyList<StaffMemberResponse>> GetAssigneesAsync(CancellationToken cancellationToken);
}

public interface IProjectService
{
    Task<PagedResult<ProjectResponse>> ListAsync(ProjectListQuery query, CancellationToken cancellationToken);
    Task<ProjectResponse> GetAsync(Guid id, CancellationToken cancellationToken);
    Task<ProjectResponse> CreateAsync(ProjectRequest request, CancellationToken cancellationToken);
    Task<ProjectResponse> UpdateAsync(Guid id, ProjectRequest request, CancellationToken cancellationToken);
    Task DeleteAsync(Guid id, CancellationToken cancellationToken);
    Task<ProjectResponse> AddMilestoneAsync(Guid id, MilestoneRequest request, CancellationToken cancellationToken);
    Task<ProjectResponse> UpdateMilestoneAsync(Guid id, Guid milestoneId, UpdateMilestoneRequest request, CancellationToken cancellationToken);
    Task<ProjectResponse> RemoveMilestoneAsync(Guid id, Guid milestoneId, CancellationToken cancellationToken);
    Task<ProjectResponse> AddUpdateAsync(Guid id, ProjectUpdateRequest request, CancellationToken cancellationToken);
}

public interface IAnnouncementService
{
    Task<PagedResult<AnnouncementResponse>> ListAsync(AnnouncementListQuery query, CancellationToken cancellationToken);
    Task<AnnouncementResponse> GetAsync(Guid id, CancellationToken cancellationToken);
    Task<AnnouncementResponse> CreateAsync(AnnouncementRequest request, CancellationToken cancellationToken);
    Task<AnnouncementResponse> UpdateAsync(Guid id, AnnouncementRequest request, CancellationToken cancellationToken);
    Task<AnnouncementResponse> SetPublishedAsync(Guid id, SetPublishedRequest request, CancellationToken cancellationToken);
    Task DeleteAsync(Guid id, CancellationToken cancellationToken);
}

public interface IDashboardService
{
    Task<DashboardSummaryResponse> GetSummaryAsync(CancellationToken cancellationToken);
    Task<IReadOnlyList<CaseSummaryResponse>> GetRecentCasesAsync(int take, CancellationToken cancellationToken);
    Task<IReadOnlyList<ActivityFeedItem>> GetActivityAsync(int take, CancellationToken cancellationToken);
    Task<ReportsSummaryResponse> GetReportsAsync(CancellationToken cancellationToken);
}

public interface ISettingsService
{
    Task<SettingsResponse> GetAsync(CancellationToken cancellationToken);
    Task<SettingsResponse> UpdateAsync(UpdateSettingsRequest request, CancellationToken cancellationToken);
    Task<SettingsResponse> UpdateCouncillorProfileAsync(UpdateCouncillorProfileRequest request, CancellationToken cancellationToken);
}

/// <summary>Sign-in and account self-service. Implemented with ASP.NET Core Identity in Infrastructure.</summary>
public interface IAuthService
{
    Task<LoginResult> LoginAsync(LoginRequest request, CancellationToken cancellationToken);
    Task LogoutAsync();
    Task<CurrentUserResponse> RegisterResidentAsync(RegisterRequest request, CancellationToken cancellationToken);
    Task<CurrentUserResponse?> GetCurrentUserAsync(CancellationToken cancellationToken);
    Task RequestPasswordResetAsync(ForgotPasswordRequest request, CancellationToken cancellationToken);
    Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken cancellationToken);
}

/// <summary>User administration (administrators only) and staff look-ups. Implemented with ASP.NET Core Identity.</summary>
public interface IUserService
{
    Task<PagedResult<UserResponse>> ListAsync(UserListQuery query, CancellationToken cancellationToken);
    Task<UserResponse> GetAsync(string id, CancellationToken cancellationToken);
    Task<UserResponse> CreateAsync(CreateUserRequest request, CancellationToken cancellationToken);
    Task<UserResponse> UpdateAsync(string id, UpdateUserRequest request, CancellationToken cancellationToken);
    Task<UserResponse> SetStatusAsync(string id, UpdateUserStatusRequest request, CancellationToken cancellationToken);
    Task<UserResponse> SetRoleAsync(string id, UpdateUserRoleRequest request, CancellationToken cancellationToken);

    /// <summary>Active administrators and councillors, for case assignment.</summary>
    Task<IReadOnlyList<StaffMemberResponse>> GetStaffAsync(CancellationToken cancellationToken);
    Task<StaffMemberResponse?> FindStaffAsync(string id, CancellationToken cancellationToken);
}
