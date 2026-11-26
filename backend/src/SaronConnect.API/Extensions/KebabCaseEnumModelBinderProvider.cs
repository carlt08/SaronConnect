using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace SaronConnect.API.Extensions;

/// <summary>
/// Lets query-string enums use the same kebab-case values as JSON, e.g. ?status=in-progress.
/// </summary>
public sealed class KebabCaseEnumModelBinderProvider : IModelBinderProvider
{
    public IModelBinder? GetBinder(ModelBinderProviderContext context)
    {
        var type = Nullable.GetUnderlyingType(context.Metadata.ModelType) ?? context.Metadata.ModelType;
        return type.IsEnum && context.BindingInfo.BindingSource != BindingSource.Body ? new KebabCaseEnumModelBinder(type) : null;
    }

    private sealed class KebabCaseEnumModelBinder(Type enumType) : IModelBinder
    {
        public Task BindModelAsync(ModelBindingContext bindingContext)
        {
            var value = bindingContext.ValueProvider.GetValue(bindingContext.ModelName).FirstValue;
            if (string.IsNullOrWhiteSpace(value))
            {
                return Task.CompletedTask;
            }

            if (!value.Any(char.IsDigit)
                && Enum.TryParse(enumType, value.Replace("-", string.Empty), ignoreCase: true, out var parsed))
            {
                bindingContext.Result = ModelBindingResult.Success(parsed);
            }
            else
            {
                bindingContext.ModelState.TryAddModelError(bindingContext.ModelName, $"'{value}' is not a valid value.");
            }
            return Task.CompletedTask;
        }
    }
}
