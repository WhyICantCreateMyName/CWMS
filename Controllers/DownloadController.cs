using Microsoft.AspNetCore.Mvc;

namespace CWMS_API.Controllers
{
    [ApiController]
    [Route("file")]
    public class FilesController : ControllerBase
    {
        [HttpGet("download")]
        public IActionResult DownloadFile([FromQuery]string path)
        {
            var cleanPath = (path ?? "").TrimStart('/', '\\');
            var filePath = Path.Combine("E:\\DATN\\Image", cleanPath);

            if (!System.IO.File.Exists(filePath))
            {
                throw new CWMS_API.Utils.AppException("Không tìm thấy file hệ thống.", System.Net.HttpStatusCode.NotFound);
            }

            var contentType = "application/octet-stream";
            var extension = Path.GetExtension(filePath).ToLowerInvariant();
            if (extension == ".png") contentType = "image/png";
            else if (extension == ".jpg" || extension == ".jpeg") contentType = "image/jpeg";
            else if (extension == ".pdf") contentType = "application/pdf";
            else if (extension == ".svg") contentType = "image/svg+xml";

            return PhysicalFile(filePath, contentType, Path.GetFileName(filePath));
        }
    }
}