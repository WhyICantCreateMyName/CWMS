using CWMS_API.Models;
using CWMS_API.Utils;
using CWMS_API.Middlewares;
using Dapper;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;
using MongoDB.Bson;

using MongoDB.Bson.Serialization;
using MongoDB.Bson.Serialization.Serializers;

// Cấu hình MongoDB Guid theo chuẩn mới
BsonSerializer.RegisterSerializer(new GuidSerializer(GuidRepresentation.Standard));

Dapper.DefaultTypeMap.MatchNamesWithUnderscores = true;

SqlMapper.AddTypeHandler(new JsonObjectTypeHandler<Role>());

var builder = WebApplication.CreateBuilder(args);

DefaultTypeMap.MatchNamesWithUnderscores = true;
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddScoped<CWMS_API.Utils.YardPlanningService>();

// Register business services
builder.Services.AddScoped<CWMS_API.Services.CargoTypes>();
builder.Services.AddScoped<CWMS_API.Services.Customers>();
builder.Services.AddScoped<CWMS_API.Services.Vehicles>();
builder.Services.AddScoped<CWMS_API.Services.Yards>();
builder.Services.AddScoped<CWMS_API.Services.Blocks>();
builder.Services.AddScoped<CWMS_API.Services.Containers>();
builder.Services.AddScoped<CWMS_API.Services.Auth>();
builder.Services.AddScoped<CWMS_API.Services.Users>();
builder.Services.AddScoped<CWMS_API.Services.Contracts>();
builder.Services.AddScoped<CWMS_API.Services.InventoryLedgers>();
builder.Services.AddScoped<CWMS_API.Services.Invoices>();
builder.Services.AddScoped<CWMS_API.Services.VnPayService>();
builder.Services.AddScoped<CWMS_API.Services.JobOrders>();
builder.Services.AddScoped<CWMS_API.Services.IotDevices>();


// builder.Services.AddScoped<YardPlanningService>();
builder.Services.AddSingleton<CWMS_API.Services.NotificationService>();
builder.Services.AddSingleton<CWMS_API.Services.MongoDbService>();
builder.Services.AddSingleton<CWMS_API.Services.IotMappingService>();
builder.Services.AddSingleton<CWMS_API.Services.EmailService>();
builder.Services.AddSingleton<CWMS_API.Services.MqttBackgroundService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<CWMS_API.Services.MqttBackgroundService>());


// Add services to the container.
builder.Services.AddSignalR();
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
    });

builder.Services.AddHttpClient();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowSpecificOrigins", builder =>
        builder.WithOrigins(
            "https://www.thanhcanghaiphong.online",
            "https://portal.thanhcanghaiphong.online",
            "http://localhost:3000",
            "http://portal.localhost:3000",
            "http://localhost:6633",
            "http://localhost:8081"
        )
               .AllowAnyMethod()
               .AllowAnyHeader()
               .AllowCredentials());
});

builder.Services.AddDbContext<DBContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "CWMS",
        Version = "v1"
    });

    // Thêm cấu hình JWT Bearer cho Swagger UI
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme.\r\n\r\n" +
                      "Enter 'Bearer' [space] and then your token in the text input below.\r\n\r\n" +
                      "Example: \"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...\"",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,     // hoặc SecuritySchemeType.Http cũng được
        Scheme = "Bearer",
        BearerFormat = "JWT"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()   // không có scopes (thường dùng cho JWT đơn giản)
        }
    });
});

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false; // Cloudflare handles TLS termination
    options.SaveToken = true;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = false,
        ValidateAudience = false,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!)
        ),
        RoleClaimType = System.Security.Claims.ClaimTypes.Role
    };
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];
            var path = context.HttpContext.Request.Path;
            if (!string.IsNullOrEmpty(accessToken) && (path.StartsWithSegments("/hubs")))
            {
                context.Token = accessToken;
            }
            else
            {
                var origin = context.Request.Headers["Origin"].ToString() ?? context.Request.Headers["Referer"].ToString() ?? "";
                bool isPortalRequest = origin.Contains("portal.thanhcanghaiphong.online") || origin.Contains("portal.localhost");

                if (isPortalRequest)
                {
                    if (context.Request.Cookies.ContainsKey("portal_jwt_token"))
                    {
                        context.Token = context.Request.Cookies["portal_jwt_token"];
                    }
                }
                else
                {
                    if (context.Request.Cookies.ContainsKey("jwt_token"))
                    {
                        context.Token = context.Request.Cookies["jwt_token"];
                    }
                }
            }
            return Task.CompletedTask;
        }
    };
});

var app = builder.Build();

// Configure the HTTP request pipeline.
app.UseMiddleware<ExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// app.UseHttpsRedirection(); // Disabled: Cloudflare Tunnel handles TLS
app.UseStaticFiles();

app.UseRouting();
app.UseCors("AllowSpecificOrigins");

app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health", () => Results.Ok(new { status = "Healthy", timestamp = DateTime.UtcNow }));

app.MapGet("/test-db", async (DBContext context) =>
{
    try
    {
        bool canConnect = await context.Database.CanConnectAsync();
        return Results.Ok(new { database = "PostgreSQL", status = canConnect ? "Connected" : "Disconnected" });
    }
    catch (Exception ex)
    {
        return Results.Problem($"PostgreSQL Connection Error: {ex.Message}");
    }
});

app.MapGet("/test-mongo", async (CWMS_API.Services.MongoDbService mongoService) =>
{
    try
    {
        var data = await mongoService.GetAsync();
        return Results.Ok(new { database = "MongoDB", status = "Connected", recordCount = data.Count });
    }
    catch (Exception ex)
    {
        return Results.Problem($"MongoDB Connection Error: {ex.Message}");
    }
});

app.MapControllers();
app.MapHub<CWMS_API.Hubs.DriverHub>("/hubs/driver");

app.Run();