using System.Diagnostics;
using FluentValidation;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using SaronConnect.Application.Common;
using SaronConnect.Domain.Common;

namespace SaronConnect.API.Middleware;

/// <summary>Maps expected application exceptions to RFC 7807 Problem Details.</summary>
public static class ProblemMapper
{
    public static ProblemDetails? TryMap(Exception exception) => exception switch
    {
        ValidationException validation => new HttpValidationProblemDetails(
            validation.Errors
                .GroupBy(e => string.IsNullOrEmpty(e.PropertyName) ? "request" : ToCamelCase(e.PropertyName))
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).Distinct().ToArray()))
        {
            Status = StatusCodes.Status400BadRequest,
            Title = "One or more validation errors occurred."
        },
        DomainException e => Problem(StatusCodes.Status400BadRequest, "The request could not be completed.", e.Message),
        NotFoundException e => Problem(StatusCodes.Status404NotFound, "Not found.", e.Message),
        ForbiddenException e => Problem(StatusCodes.Status403Forbidden, "Forbidden.", e.Message),
        AuthenticationRequiredException e => Problem(StatusCodes.Status401Unauthorized, "Sign-in required.", e.Message),
        OperationNotAllowedException e => Problem(StatusCodes.Status409Conflict, "Not allowed.", e.Message),
        UniqueConstraintException => Problem(StatusCodes.Status409Conflict, "Conflict.",
            "The record could not be saved because a unique value is already in use. Please try again."),
        _ => null
    };

    public static void AddTraceId(ProblemDetails problem, HttpContext context) =>
        problem.Extensions["traceId"] = Activity.Current?.Id ?? context.TraceIdentifier;

    private static ProblemDetails Problem(int status, string title, string? detail) => new() { Status = status, Title = title, Detail = detail };

    // "Resident.FullName" -> "resident.fullName", matching the JSON property names.
    private static string ToCamelCase(string path) =>
        string.Join('.', path.Split('.').Select(p => p.Length == 0 ? p : char.ToLowerInvariant(p[0]) + p[1..]));
}

/// <summary>Handles expected exceptions thrown by controllers and services (no error logging: they are normal outcomes).</summary>
public sealed class ApiExceptionFilter : IExceptionFilter
{
    public void OnException(ExceptionContext context)
    {
        var problem = ProblemMapper.TryMap(context.Exception);
        if (problem is null) return;

        ProblemMapper.AddTraceId(problem, context.HttpContext);
        context.Result = new ObjectResult(problem) { StatusCode = problem.Status, ContentTypes = { "application/problem+json" } };
        context.ExceptionHandled = true;
    }
}

/// <summary>
/// Last line of defence for unexpected errors. They are logged in full, but the client only receives a generic
/// message and a trace id, never a stack trace.
/// </summary>
public sealed class ApiExceptionHandler(IProblemDetailsService problemDetails, ILogger<ApiExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is OperationCanceledException && context.RequestAborted.IsCancellationRequested)
        {
            return true;
        }

        var problem = ProblemMapper.TryMap(exception) ?? exception switch
        {
            BadHttpRequestException e => new ProblemDetails { Status = e.StatusCode, Title = "Bad request." },
            _ => new ProblemDetails { Status = StatusCodes.Status500InternalServerError, Title = "An unexpected error occurred." }
        };

        if (problem.Status >= 500)
        {
            logger.LogError(exception, "Unhandled exception for {Method} {Path}", context.Request.Method, context.Request.Path);
        }

        ProblemMapper.AddTraceId(problem, context);
        context.Response.StatusCode = problem.Status ?? StatusCodes.Status500InternalServerError;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext { HttpContext = context, ProblemDetails = problem });
    }
}
