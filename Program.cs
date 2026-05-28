using MidnightLanterns.Hubs; // 1. ADD THIS: To let the file know where your Hub is

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllersWithViews();

// 2. ADD THIS: Register SignalR services so the server can use WebSockets
builder.Services.AddSignalR();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseRouting();
app.UseAuthorization();

// This line allows ASP.NET to serve the static files in our wwwroot folder (like CSS/JS)
app.MapStaticAssets();

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}")
    .WithStaticAssets();

// 3. ADD THIS: Map an endpoint for the browsers to connect to the Hub
app.MapHub<LanternHub>("/lanternHub");

app.Run();