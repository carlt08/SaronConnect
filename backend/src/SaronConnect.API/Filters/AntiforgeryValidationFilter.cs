using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using SaronConnect.API.Configuration;

namespace SaronConnect.API.Filters;

/// <summary>
/// CSRF protection for cookie authentication: every state-changing request must echo the token from the
/// XSRF-TOKEN cookie in the X-XSRF-TOKEN header. Another site can send the cookie but cannot read it.
/// </summary>
public sealed class AntiforgeryValidationFilter(IAntiforgery antiforgery) : IAsyncAuthorizationFilter
{
    public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        var method = context.HttpContext.Request.Method;
        if (HttpMethods.IsGet(method) || HttpMethods.IsHead(method) || HttpMethods.IsOptions(method) || HttpMethods.IsTrace(method))
        {
            return;
        }

        try
        {
            await antiforgery.ValidateRequestAsync(context.HttpContext);
        }
        catch (AntiforgeryValidationException)
        {
            context.Result = new ObjectResult(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Missing or invalid CSRF token.",
                Detail = $"Call GET /api/auth/csrf-token (or GET /api/auth/me) and send the {Csrf.CookieName} cookie value in the {Csrf.HeaderName} header."
            })
            { StatusCode = StatusCodes.Status400BadRequest };
        }
    }
}

public static class AntiforgeryExtensions
{
    /// <summary>Issues a CSRF token bound to the current user and stores it in the JavaScript-readable XSRF-TOKEN cookie.</summary>
    public static void IssueTokenCookie(this IAntiforgery antiforgery, HttpContext context)
    {
        var tokens = antiforgery.GetAndStoreTokens(context);
        context.Response.Cookies.Append(Csrf.CookieName, tokens.RequestToken!, new CookieOptions
        {
            HttpOnly = false,
            Secure = true,
            SameSite = SameSiteMode.Strict,
            Path = "/"
        });
    }
}
