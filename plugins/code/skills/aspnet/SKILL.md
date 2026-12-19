---
name: aspnet
description: Use when writing or reviewing code in any ASP.NET Core project — MediatR, FluentValidation, domain errors and ProblemDetails, entities, slices or layers, Mapperly, build verification.
---

# ASP.NET Core

> **Extends:** `code:cs`. This file holds only what is shared across ASP.NET Core projects.

---

## Shared Terminology

- **Command / Query** — the MediatR `IRequest<T>` record that represents an operation.
- **Rich entities** — private setters, no public parameterless constructor, static factory method that enforces invariants (e.g. `Customer.Restore(...)`), persistence hidden behind a repository interface (`ICustomerRepository`).
- **Domain errors** — custom exception types in the project's domain errors folder: `NotFoundError`, `BadRequestError`, `ConflictError`. Guard clauses always throw domain errors, never raw exceptions.

---

## Repository conventions

| Rule                    | Law                                                                                                                                                                                 |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Package versions        | central: every version in `Directory.Packages.props`, `<PackageReference>` carries the name only                                                                                     |
| SDK                     | pinned in `global.json`                                                                                                                                                             |
| dotnet tools            | manifest in `.config/dotnet-tools.json`                                                                                                                                             |
| Project names           | `<Product>.<Layer>` (no company prefix); folder = project = assembly = root namespace                                                                                                |
| Test projects           | `<Product>.UnitTests` (pure, no I/O), `<Product>.IntegrationTests` (in-process host, fake downstreams), `<Product>.FunctionalTests` (real databases), shared `<Product>.Testing`       |
| Test project folders    | named after the area under test, PascalCase, one level; bootstrap classes xUnit needs inside the test assembly (collection definitions, module initializers) go to `Fixtures/`      |
| One type per file       | StyleCop SA1402 as error                                                                                                                                                            |
| File name = type name   | StyleCop SA1649 as error; a second type with the same name and other type parameters goes to `Name{T}.cs`                                                                            |
| Namespace = folder      | IDE0130 as error (`EnforceCodeStyleInBuild`, `CompilerVisibleProperty` RootNamespace + ProjectDir)                                                                                  |

Enforcement lives in the repo: `StyleCop.Analyzers` as a `GlobalPackageReference` (C# projects only, `docker-compose.dcproj` has no framework), every StyleCop category set to `none` in `.editorconfig` except SA1402/SA1649, settings in `.config/stylecop.json`, `SA0001` in `NoWarn`. The web project's Dockerfile copies `global.json`, `Directory.Build.props` and `Directory.Packages.props` before `dotnet restore`.

---

## Stack

Every package must cost nothing for the project's use (`policy:standard-first`).

| Package                   | Version / Note                                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MediatR**               | **12.5.0 — pinned.** Last Apache-2.0/MIT release. Do not bump past 12.5.0 without a license decision.                                             |
| **FluentValidation**      | All input validation via `AbstractValidator<TCommand>`; auto-discovered by `AddValidatorsFromAssembly` — never register validators individually.  |
| **Serilog**               | `Serilog.AspNetCore` + `Serilog.Expressions`; configured once via `Configure(this ConfigureHostBuilder)` using `ExpressionTemplate` console sink. |

---

## Framework-First Order

Before writing any custom code, exhaust the following in sequence:

1. **MediatR** — commands, queries, `IPipelineBehavior` (validation, logging).
2. **FluentValidation** — all input validation via pipeline.
3. **ASP.NET Core** — `IExceptionHandler`, `ProblemDetails`, middleware, health checks, model binders.
4. Custom logic — only when no framework mechanism covers the case.

---

## Error Handling

Guard clauses in handlers throw domain error types. A central `IExceptionHandler` translates them to snake_case `ProblemDetails` with `code` and `trace_id` extensions:

```csharp
// In handler
if (customer == null) throw new NotFoundError("Customer not found.", "CUSTOMER_NOT_FOUND");

// In IExceptionHandler — adds code + trace_id to ProblemDetails
IDictionary<string, object?> extensions = context.ProblemDetails.Extensions;
extensions["code"] = error.Code;
extensions["trace_id"] = Activity.Current?.Id ?? context.HttpContext.TraceIdentifier;
```

---

## Build Verification

```shell
dotnet test *.slnx
```

Builds the solution and runs every test project (unit, integration, e2e — any layers present). A solution with no test projects still builds and exits 0. Must produce **0 errors, 0 failures**. Run after every change before declaring done. Entrypoint order: `code:core` → *Build Verification*.

---

## Vertical slices

```
Root/
├── Common/<Concern>/      ← cross-cutting infrastructure
│   ├── Configuration/
│   ├── Domain/            Error types
│   └── ...
└── Features/<Aggregate>/   ← vertical slices
    ├── ThingController.cs
    ├── CreateThingCommand.cs
    ├── CreateThingCommandHandler.cs
    └── ThingMapper.cs
```

### Thin controllers (HTTP-triggered slices)
```csharp
[ApiController]
[Route("v1/things")]
public class ThingController(ISender sender) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<ThingResponse>> Create(CreateThingCommand command, CancellationToken token)
    {
        return Ok(await sender.Send(command, token));
    }
}
```

### BackgroundService (non-HTTP-triggered slices)
Slices triggered by a TCP feed, timer, or external event use a `BackgroundService` that sends through the same `IRequestHandler`. Never bypass MediatR for domain operations.

---

## Layers

### Presentation (Controllers)
- Inject `IMediator` via primary constructor; mappers are static (no injection).
- Guard clauses before mapping.
- Return typed `ActionResult`.
- Decorate with `[ApiVersion]`, `[Route]`, `[ProducesResponseType]`.

### Application (Handlers + Managers)
- **Handlers** — thin: extract request properties, call manager, return result. No business logic.
- **Managers** — business orchestration: idempotency check first (if applicable), invariant checks via domain errors.

### Domain (Entities + Errors)
- Guard clauses use `BadRequestError` / `NotFoundError` / `ConflictError` from `Domain/Errors/`.

### Infrastructure (EF + Protos + Services)
- EF configurations: `IEntityTypeConfiguration<T>` in `Infrastructure/Configurations/`. Fluent API only. String enum conversion. `xmin` shadow property for PostgreSQL optimistic concurrency.

---

## EF Core and Mapperly

- **EF Core:** Fluent API only; no data annotations on entities.
- **Mapperly** (`Riok.Mapperly`, Apache-2.0, compile-time source generator) replaces AutoMapper, whose releases after 14.0.0 are paid (RPL) and whose 14.0.0 carries a High advisory. Static partial `*Mapper` classes.

| Rule                                                                                                                                                                         | Why                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[Mapper(RequiredMappingStrategy = RequiredMappingStrategy.Target)]` on every mapper                                                                                          | an unmapped target member is a build warning (= error under the 0-warning rule); unmapped source members are fine                                        |
| Polymorphic trees: `[MapDerivedType<TSource, TTarget>]` per pair on the base method                                                                                           | generated type switch; a missing pair fails the build, not the first request                                                                             |
| A mapping that needs an extra parameter (e.g. `idempotencyKey`) dispatches by hand to one partial method per derived type                                                     | Mapperly 4.3 does not pass extra parameters into `[MapDerivedType]` mappings                                                                             |
| Nested members use the declared concrete type (`Period`, not `IPeriod`) in user mapping signatures                                                                           | otherwise Mapperly does not pick the method                                                                                                              |
| Models with protected parameterless constructors: `IncludedConstructors = MemberVisibility.All` and `[MapperIgnoreTarget(nameof(...))]` for fields the source does not have | same result as AutoMapper's protected-ctor + `Ignore()`                                                                                                   |
| Conversions that must throw a domain error (string → `ResourcePath` with 400) are named with `[MapProperty(nameof(…), nameof(…), Use = nameof(Method))]`                     | otherwise Mapperly prefers the type's implicit cast, which throws a generic exception (500); protobuf code has no nullability annotations, so automatic matching misses `string` vs `string?` |
| A user method that validates absence takes the nullable type (`OrderProto.Period? source`)                                                                            | Mapperly skips a null source for non-nullable parameters, so the method's `REQUIRED` check would never run                                              |
| Hand-written static methods (no `[Mapper]`) where generation adds nothing: proto oneofs, `HasX` presence, `"O"` UTC timestamps, downstream gRPC requests                       | the generator would only wrap the same code                                                                                                              |
| Read the generated `*.g.cs` once per new mapper (`-p:EmitCompilerGeneratedFiles=true -p:CompilerGeneratedFilesOutputPath=obj/gen`)                                          | that is how the two behaviour differences above were caught                                                                                              |
