/**
 * Tự động tính toán chữ số kiểm tra (Check digit thứ 11) theo tiêu chuẩn ISO 6346
 * dựa trên 10 ký tự đầu tiên của container.
 * 10 ký tự đầu bắt buộc phải đúng chuẩn: 3 chữ cái đầu (Mã sở hữu) + 1 chữ cái [UJZ] (Mã thiết bị) + 6 chữ số (Số sê-ri).
 * 
 * @param container10Char Chuỗi 10 ký tự đầu của container (tự động chuyển viết hoa, bỏ cách)
 * @returns Chữ số kiểm tra duy nhất (0-9) nếu hợp lệ, ngược lại trả về null
 */
export function calculateISO6346CheckDigit(container10Char: string): number | null {
  if (!container10Char) return null;

  const cleanStr = container10Char.replace(/\s+/g, "").toUpperCase();

  // Kiểm tra định dạng 10 ký tự: 3 chữ cái đầu + [UJZ] + 6 chữ số tiếp theo
  const regex = /^[A-Z]{3}[UJZ]\d{6}$/;
  if (!regex.test(cleanStr)) {
    return null;
  }

  // Bảng ánh xạ giá trị chữ cái theo tiêu chuẩn ISO 6346
  const charValues: Record<string, number> = {
    A: 10, B: 12, C: 13, D: 14, E: 15, F: 16, G: 17, H: 18, I: 19,
    J: 20, K: 21, L: 23, M: 24, N: 25, O: 26, P: 27, Q: 28, R: 29,
    S: 30, T: 31, U: 32, V: 34, W: 35, X: 36, Y: 37, Z: 38
  };

  let sum = 0;

  // Tính tổng tích lũy với trọng số lũy thừa 2 (2^i)
  for (let i = 0; i < 10; i++) {
    const char = cleanStr[i];
    let val = 0;

    if (char >= "A" && char <= "Z") {
      val = charValues[char] ?? 0;
    } else {
      val = parseInt(char, 10);
    }

    const weight = Math.pow(2, i);
    sum += val * weight;
  }

  // Chia lấy dư cho 11
  const calculatedCheckDigit = sum % 11;

  // Theo tiêu chuẩn ISO 6346: Nếu số dư là 10, chữ số kiểm tra sẽ được đặt là 0
  return calculatedCheckDigit === 10 ? 0 : calculatedCheckDigit;
}

/**
 * Kiểm tra định dạng mã container theo tiêu chuẩn quốc tế ISO 6346.
 * Một mã chuẩn bao gồm đúng 11 ký tự: 10 ký tự thông tin + 1 chữ số kiểm tra ở cuối.
 * 
 * @param containerNo Chuỗi mã container 11 ký tự cần kiểm tra
 * @returns true nếu mã đúng chuẩn ISO 6346, ngược lại false
 */
export function isValidContainerISO6346(containerNo: string): boolean {
  if (!containerNo) return false;

  const cleanStr = containerNo.replace(/\s+/g, "").toUpperCase();
  if (cleanStr.length !== 11) return false;

  const first10 = cleanStr.substring(0, 10);
  const actualCheckDigit = parseInt(cleanStr[10], 10);

  const calculated = calculateISO6346CheckDigit(first10);
  if (calculated === null) return false;

  return calculated === actualCheckDigit;
}
