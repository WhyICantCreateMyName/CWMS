namespace CWMS_API.Utils
{
    public static class FileHelper
    {
        public static string GenerateDownloadLink(HttpRequest request ,string? path)
        {
            return $"{request.Scheme}://{request.Host}/file/download?path={path}&t={DateTime.Now.ToString()}"; //tham số t để ép trình duyệt tải lại ảnh tránh tình trạng cache cùng 1 link khiến ảnh không làm mới
        }

        public static async Task<string> SaveFileAsync(IFormFile file, string folderName, string? fileName = null, bool useRandomName = false)
        {
            if (file == null || file.Length == 0)
                throw new ArgumentException("Invalid file");

            var folderPath = Path.Combine("E:\\DATN\\Image", folderName);

            if (!Directory.Exists(folderPath))
            {
                Directory.CreateDirectory(folderPath);
            }


            string finalFileName = fileName ?? (useRandomName
                ? $"{Guid.NewGuid()}_{Path.GetFileName(file.FileName)}"
                : Path.GetFileName(file.FileName));


            var filePath = Path.Combine(folderPath, finalFileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            return finalFileName;
        }
        public static bool DeleteFileAsync(string folderName, string fileName)
        {
            var filePath = Path.Combine("E:\\DATN\\Image", folderName, fileName);
            if (File.Exists(filePath))
            {
                File.Delete(filePath);
                return true;
            }
            return false;
        }
    }
}