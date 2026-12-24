---
name: cs
description: Use when writing, reviewing or planning any C# code — libraries, consoles, workers, and every ASP.NET Core project.
---

# C#

> **Extends:** `code:core`. This file holds only what is specific to C#.

The `.editorconfig` in each project is the machine-enforced ground truth. The rules below match it; where this document adds detail or stricter rules, this document wins.

## Expressions and types

### Simplify only hard expressions
`x ?? y`, `a?.b` and a single `condition ? a : b` are normal, readable code: use them freely. Simplify an expression **only when it is hard to read**: a nested ternary, a ternary whose branches are themselves compound expressions, or a long chain mixing `?.`, `??` and `?:`. Break those into guard clauses or named locals.
```csharp
// FINE: simple, reads at a glance
string? expiry = coupon.HasExpiry ? coupon.Expiry : null;

// WRONG: too much in one expression
decimal change = (prices.Length > 0 ? prices[^1].Amount : 0) - (prices.Length > 1 ? prices[^2].Amount : 0);

// RIGHT: named steps
decimal latest = 0;
if (prices.Length > 0) latest = prices[^1].Amount;
decimal previous = 0;
if (prices.Length > 1) previous = prices[^2].Amount;
decimal change = latest - previous;
```

### Types come from narrowing, never from an assertion
A type is proven with `is T name` (or its negation), never asserted with a cast `(T) x` or `x as T`. A number conversion such as `(int) count` converts a value and stays.
```csharp
if (!(person is Customer customer)) throw new InvalidOperationException("Customer expected.");
```

### A tuple only to deconstruct by position
A tuple is fine when every use takes it apart at once by position: `foreach ((string name, int count) in totals)`, `(string value, int length) = match;`. A tuple read by member or index anywhere (`total.Count`, `item.Item2`) becomes a named type, because a reader has to decode it at every use.

### No intermediate collections
A parameter that is only iterated takes `IEnumerable<T>`. A collection is built only when the code looks values up by key, indexes it, counts it or keeps it; nothing is copied (`[.. items]`, `ToArray()`, `ToList()`) just to loop over it. On hot paths, parallel arrays are paired with an indexed loop.


## Absence — never fabricate a value to hide it

The rule, its order and the builder exemption are in `code:core` → *Absence*. In C#, executing logic means controllers, handlers, mappers, converters, binders, middleware, config parsing, services and interceptors; the builder exemption covers EF entity materialization, STJ deserialization ctors and value-type struct defaults (their `= default!` / parameterless-ctor / backing-field defaults).

In executing logic: `!` fakes a non-null from a possibly-null value; `?? string.Empty`, `?? 0`, `?? false`, `?? Guid.Empty`, `= string.Empty` (as a parse fallback), and `return default;` fake a value from a failure or missing input. Both patterns hide the absence instead of resolving it — the mess surfaces far from its cause.

A `default(T)` that is a genuinely-correct domain value is fine; a `default(T)` masking a *failure* is not.

```csharp
// WRONG — executing logic fabricating values
string value = result.FirstValue ?? string.Empty;   // absence hidden as ""
string password = string.Empty;                     // startup parser invents a blank password
if (string.IsNullOrEmpty(text)) return default;     // invalid input → default value
string? name = GetName()!;                          // null silenced with !

// ALLOWED — framework-builder model (not executing logic — exempt)
public string CustomerId { get; private set; } = default!;   // EF entity: ORM sets the real value

// RIGHT — executing logic
string? value = result.FirstValue;                          // stays null; next guard handles it
if (userInfoParts.Length > 1) builderConnection.Password = Uri.UnescapeDataString(userInfoParts[1]);
if (string.IsNullOrEmpty(text)) throw new JsonException("Value must not be empty.");
OrderResponse body = await response.Content.ReadFromJsonAsync<OrderResponse>(options);
Assert.NotNull(body);  // [NotNull]: narrows type AND fails test if absent
```

---

## Layout & formatting

### Target-typed `new()` when type is on the left
```csharp
// REQUIRED
Dictionary<string, object?> extensions = new();
ProblemDetails problem = new();

// WRONG — type repeated
Dictionary<string, object?> extensions = new Dictionary<string, object?>();
```
Never repeat the type: declare it once on the left, `new()` on the right. In `.editorconfig` the matching rule is `csharp_style_implicit_object_creation_when_type_is_apparent = true:warning` (not `false:warning`).

### Collection expressions `[ ]` — always and everywhere
Use `[ ]` for all collection construction and collection literals:
```csharp
// RIGHT
string[] tags = ["a", "b", "c"];
List<int> ids = [1, 2, 3];
int[] spread = [.. first, .. second];
```
Dictionary construction uses `new() { { key, value } }` (collection-style `{ { } }` syntax is the dictionary-entry constructor).

### Allman braces
`{` always on its own line — classes, methods, `if`, `for`, `try`, everything.

### File-scoped namespaces (no braces)
```csharp
namespace Shop.Features.Users;
```
Namespace must match the file's folder path (`dotnet_style_namespace_match_folder = true`).


### Modifier order
`public, private, protected, internal, file, static, extern, new, virtual, abstract, sealed, override, readonly, unsafe, required, volatile, async`

### `using` directives outside and before the `namespace` declaration

### Primary constructor first
Every class, struct and record uses a primary constructor, not only one that stores injected dependencies. Properties are set from it on their initial line.
```csharp
public class Handler(IManager manager) : IRequestHandler<...> { ... }
```

A standard constructor is written only when a primary one is impossible (the constructor must run statements) or makes the code worse. A second constructor beside the primary one chains to it with `: this(...)`.

Needing `this` in an initializer is not yet a reason: first look for a design that does not need it. Never turn an existing primary constructor into a standard one as a side effect of another change.
```csharp
// WRONG: a standard constructor, only to pass `this`
public class Order
{
	public int Id { get; }
	public decimal Total { get; }
	public Invoice Invoice { get; }

	public Order(int id, decimal total)
	{
		Id = id;
		Total = total;
		Invoice = new(this);
	}
}

// RIGHT: the invoice takes the data it needs, not the whole order
public class Order(int id, decimal total)
{
	public int Id { get; } = id;
	public decimal Total { get; } = total;
	public Invoice Invoice { get; } = new(id, total);
}
```


## Behaviour lives on its owner

A method lives on the class whose data it works with. This is the anemic-model ban applied to functions: logic about a type's data is a method of that type, called from outside, never rebuilt beside it.

1. A body that needs another type's answer calls that type's own method: `order.Total()`, `customer.CanPay(order)`.
2. When the owner has no such method, add it to the owner, as part of its behaviour.
3. A private helper is the last resort, after 1 and 2 found no owner. A `private static` method that takes other objects as parameters is feature envy: move it to the type it reads.
4. A **declaration-shaped class** (a list of declarations: a route table, a DI registration, a mapper profile) holds only its declarations. Each body is written out in full where it is declared and calls owners' methods; it never calls a helper of the declaring class. Code that repeats across overloads stays repeated there.

```csharp
// WRONG: a helper in a route table
routes.MapGet("/orders/{id}/total", static (int id, Store store) => Total(store.Find(id)));
private static decimal Total(Order order) => order.Lines.Sum(line => line.Price * line.Count);

// RIGHT: the body asks the owner
routes.MapGet("/orders/{id}/total", static (int id, Store store) => store.Find(id).Total);
```
