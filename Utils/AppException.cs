using System.Net;

namespace CWMS_API.Utils
{
    public class AppException : Exception
    {
        public HttpStatusCode StatusCode { get; }
        public string? Field { get; }

        public AppException(string message, HttpStatusCode statusCode = HttpStatusCode.BadRequest, string? field = null)
            : base(message)
        {
            StatusCode = statusCode;
            Field = field;
        }
    }
}
