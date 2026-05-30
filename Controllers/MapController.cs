using System;
using System.Net.Http;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;

namespace CWMS_API.Controllers
{
    [Route("map")]
    [ApiController]
    [Authorize]
    public class MapController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly string _osrmBaseUrl;

        public MapController(IHttpClientFactory httpClientFactory, IConfiguration configuration)
        {
            _httpClientFactory = httpClientFactory;
            // Get OSRM URL from appsettings, default to localhost:8733
            _osrmBaseUrl = configuration.GetValue<string>("OSRM:BaseUrl", "http://localhost:8733");
        }

        [HttpGet("route")]
        public async Task<IActionResult> GetRoute(
            [FromQuery] string coordinates,
            [FromQuery] string overview = "full",
            [FromQuery] string geometries = "geojson")
        {
            if (string.IsNullOrEmpty(coordinates))
            {
                return BadRequest(new { message = "Coordinates parameter is required." });
            }

            try
            {
                var client = _httpClientFactory.CreateClient();
                // Construct the local OSRM query
                var osrmUrl = $"{_osrmBaseUrl.TrimEnd('/')}/route/v1/driving/{coordinates}?overview={overview}&geometries={geometries}";

                var response = await client.GetAsync(osrmUrl);
                if (response.IsSuccessStatusCode)
                {
                    var content = await response.Content.ReadAsStringAsync();
                    // Return as Content with application/json type is extremely fast and avoids serialization overhead
                    return Content(content, "application/json");
                }

                // If local OSRM fails or is offline, let's gracefully fall back to the public OSRM server so the app never breaks!
                Console.WriteLine("Local OSRM query failed, falling back to public engine...");
                var fallbackUrl = $"https://router.project-osrm.org/route/v1/driving/{coordinates}?overview={overview}&geometries={geometries}";
                
                var fallbackResponse = await client.GetAsync(fallbackUrl);
                if (fallbackResponse.IsSuccessStatusCode)
                {
                    var content = await fallbackResponse.Content.ReadAsStringAsync();
                    return Content(content, "application/json");
                }

                return StatusCode((int)fallbackResponse.StatusCode, new { message = "OSRM routing service failed." });
            }
            catch (Exception ex)
            {
                // Fallback to public engine on network errors
                try
                {
                    var client = _httpClientFactory.CreateClient();
                    var fallbackUrl = $"https://router.project-osrm.org/route/v1/driving/{coordinates}?overview={overview}&geometries={geometries}";
                    var fallbackResponse = await client.GetAsync(fallbackUrl);
                    if (fallbackResponse.IsSuccessStatusCode)
                    {
                        var content = await fallbackResponse.Content.ReadAsStringAsync();
                        return Content(content, "application/json");
                    }
                }
                catch (Exception fallbackEx)
                {
                    Console.WriteLine($"Fallback OSRM also failed: {fallbackEx.Message}");
                }

                return StatusCode(500, new { message = $"Failed to query OSRM routing: {ex.Message}" });
            }
        }

        [HttpGet("{service}/v1/{profile}/{coordinates}")]
        public async Task<IActionResult> ProxyOsrm(
            string service,
            string profile,
            string coordinates)
        {
            var queryString = Request.QueryString.ToString();
            try
            {
                var client = _httpClientFactory.CreateClient();
                var osrmUrl = $"{_osrmBaseUrl.TrimEnd('/')}/{service}/v1/{profile}/{coordinates}{queryString}";

                var response = await client.GetAsync(osrmUrl);
                if (response.IsSuccessStatusCode)
                {
                    var content = await response.Content.ReadAsStringAsync();
                    return Content(content, "application/json");
                }

                var fallbackUrl = $"https://router.project-osrm.org/{service}/v1/{profile}/{coordinates}{queryString}";
                var fallbackResponse = await client.GetAsync(fallbackUrl);
                if (fallbackResponse.IsSuccessStatusCode)
                {
                    var content = await fallbackResponse.Content.ReadAsStringAsync();
                    return Content(content, "application/json");
                }

                return StatusCode((int)fallbackResponse.StatusCode, new { message = $"OSRM {service} service failed." });
            }
            catch (Exception ex)
            {
                try
                {
                    var client = _httpClientFactory.CreateClient();
                    var fallbackUrl = $"https://router.project-osrm.org/{service}/v1/{profile}/{coordinates}{queryString}";
                    var fallbackResponse = await client.GetAsync(fallbackUrl);
                    if (fallbackResponse.IsSuccessStatusCode)
                    {
                        var content = await fallbackResponse.Content.ReadAsStringAsync();
                        return Content(content, "application/json");
                    }
                }
                catch (Exception fallbackEx)
                {
                    Console.WriteLine($"Fallback OSRM also failed: {fallbackEx.Message}");
                }

                return StatusCode(500, new { message = $"Failed to query OSRM {service} service: {ex.Message}" });
            }
        }
    }
}
