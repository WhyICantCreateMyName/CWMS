using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;

namespace CWMS_API.Services
{
    public class VnPayService
    {
        private readonly string _tmnCode;
        private readonly string _hashSecret;
        private readonly string _baseUrl;

        public VnPayService(IConfiguration config)
        {
            _tmnCode = config["VnPay:TmnCode"] ?? "";
            _hashSecret = config["VnPay:HashSecret"] ?? "";
            _baseUrl = config["VnPay:BaseUrl"] ?? "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
        }

        public string CreatePaymentUrl(string orderId, decimal amount, string orderInfo, string ipAddr, HttpRequest request)
        {
            var createDate = DateTime.Now.ToString("yyyyMMddHHmmss");

            var returnUrl = $"{request.Scheme}://{request.Host}{request.PathBase}/invoice/payment/vnpay-callback";

            // VNPay yêu cầu nhân 100 và làm tròn thành số nguyên long
            long vnpAmount = (long)Math.Round(amount * 100);

            // Sử dụng SortedDictionary để tự động sắp xếp các tham số theo bảng chữ cái A-Z
            var vnpParams = new SortedDictionary<string, string>(StringComparer.Ordinal)
            {
                { "vnp_Version", "2.1.0" },
                { "vnp_Command", "pay" },
                { "vnp_TmnCode", _tmnCode },
                { "vnp_Locale", "vn" },
                { "vnp_CurrCode", "VND" },
                { "vnp_TxnRef", orderId },
                { "vnp_OrderInfo", orderInfo },
                { "vnp_OrderType", "other" },
                { "vnp_Amount", vnpAmount.ToString() },
                { "vnp_ReturnUrl", returnUrl },
                { "vnp_IpAddr", ipAddr },
                { "vnp_CreateDate", createDate }
            };

            var signDataBuilder = new StringBuilder();
            var queryUrlBuilder = new StringBuilder();

            foreach (var kv in vnpParams)
            {
                if (!string.IsNullOrEmpty(kv.Value))
                {
                    // Encode giống hệt sortObject trong TypeScript
                    string encodedKey = Uri.EscapeDataString(kv.Key);
                    string encodedVal = Uri.EscapeDataString(kv.Value).Replace("%20", "+");

                    if (signDataBuilder.Length > 0)
                    {
                        signDataBuilder.Append("&");
                        queryUrlBuilder.Append("&");
                    }

                    signDataBuilder.Append(encodedKey).Append("=").Append(encodedVal);
                    queryUrlBuilder.Append(encodedKey).Append("=").Append(encodedVal);
                }
            }

            // Ký mã bảo mật HMACSHA512
            string secureHash = HmacSha512(_hashSecret, signDataBuilder.ToString());
            queryUrlBuilder.Append("&vnp_SecureHash=").Append(secureHash);

            return _baseUrl + "?" + queryUrlBuilder.ToString();
        }

        public bool VerifyReturnUrl(Dictionary<string, string> vnpParams)
        {
            if (!vnpParams.TryGetValue("vnp_SecureHash", out var secureHash))
            {
                return false;
            }

            var sortedParams = new SortedDictionary<string, string>(StringComparer.Ordinal);
            foreach (var kv in vnpParams)
            {
                if (kv.Key != "vnp_SecureHash" && kv.Key != "vnp_SecureHashType")
                {
                    sortedParams.Add(kv.Key, kv.Value);
                }
            }

            var signDataBuilder = new StringBuilder();
            foreach (var kv in sortedParams)
            {
                if (!string.IsNullOrEmpty(kv.Value))
                {
                    string encodedKey = Uri.EscapeDataString(kv.Key);
                    string encodedVal = Uri.EscapeDataString(kv.Value).Replace("%20", "+");

                    if (signDataBuilder.Length > 0)
                    {
                        signDataBuilder.Append("&");
                    }

                    signDataBuilder.Append(encodedKey).Append("=").Append(encodedVal);
                }
            }

            string generatedHash = HmacSha512(_hashSecret, signDataBuilder.ToString());
            return string.Equals(secureHash, generatedHash, StringComparison.OrdinalIgnoreCase);
        }

        private static string HmacSha512(string key, string data)
        {
            var keyBytes = Encoding.UTF8.GetBytes(key);
            var dataBytes = Encoding.UTF8.GetBytes(data);

            using (var hmac = new HMACSHA512(keyBytes))
            {
                var hashBytes = hmac.ComputeHash(dataBytes);
                return Convert.ToHexString(hashBytes).ToLower();
            }
        }
    }
}
