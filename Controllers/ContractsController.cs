using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using CWMS_API.Services;

namespace CWMS_API.Controllers
{
    public class CreateContractRequest
    {
        public Guid CustomerId { get; set; }
        public string ContractNumber { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public decimal Lolo20ftFee { get; set; }
        public decimal Lolo40ftFee { get; set; }
        public decimal Lolo45ftFee { get; set; }
        public int FreeDays { get; set; }
        public int Tier1MaxDay { get; set; }
        public decimal Tier1Fee { get; set; }
        public int Tier2MaxDay { get; set; }
        public decimal Tier2Fee { get; set; }
        public decimal Tier3Fee { get; set; }
        public decimal ReeferPowerFee { get; set; }
        public decimal InternalTransportFee { get; set; }
    }

    public class UpdateContractRequest
    {
        public string? ContractNumber { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public decimal? Lolo20ftFee { get; set; }
        public decimal Lolo40ftFee { get; set; }
        public decimal Lolo45ftFee { get; set; }
        public int? FreeDays { get; set; }
        public int? Tier1MaxDay { get; set; }
        public decimal? Tier1Fee { get; set; }
        public int? Tier2MaxDay { get; set; }
        public decimal? Tier2Fee { get; set; }
        public decimal? Tier3Fee { get; set; }
        public decimal? ReeferPowerFee { get; set; }
        public decimal? InternalTransportFee { get; set; }
        public string? Status { get; set; }
    }

    [Route("contract")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher")]
    public class ContractsController : ControllerBase
    {
        private readonly Contracts _contractsService;

        public ContractsController(Contracts contractsService)
        {
            _contractsService = contractsService;
        }

        [HttpGet]
        public async Task<IActionResult> GetContracts(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] Guid? customerId = null,
            [FromQuery] string? status = null)
        {
            var (total, items) = await _contractsService.GetContractsAsync(page, limit, keyword, customerId, status);

            var formattedItems = items.Select(c => new
            {
                c.ContractId,
                c.ContractNumber,
                c.StartDate,
                c.EndDate,
                c.Lolo20ftFee,
                Lolo40ftFee = c.Lolo40ft45ftFee,
                Lolo45ftFee = c.Lolo40ft45ftFee,
                c.FreeDays,
                c.Tier1MaxDay,
                c.Tier1Fee,
                c.Tier2MaxDay,
                c.Tier2Fee,
                c.Tier3Fee,
                c.ReeferPowerFee,
                c.InternalTransportFee,
                c.Status,
                c.Customer
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetContractById(Guid id)
        {
            var contract = await _contractsService.GetContractByIdAsync(id);

            return Ok(new
            {
                contract.ContractId,
                contract.ContractNumber,
                contract.StartDate,
                contract.EndDate,
                contract.Lolo20ftFee,
                Lolo40ftFee = contract.Lolo40ft45ftFee,
                Lolo45ftFee = contract.Lolo40ft45ftFee,
                contract.FreeDays,
                contract.Tier1MaxDay,
                contract.Tier1Fee,
                contract.Tier2MaxDay,
                contract.Tier2Fee,
                contract.Tier3Fee,
                contract.ReeferPowerFee,
                contract.InternalTransportFee,
                contract.Status,
                contract.Customer
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateContract([FromBody] CreateContractRequest request)
        {
            try
            {
                var contract = new Contract
                {
                    CustomerId = request.CustomerId,
                    ContractNumber = request.ContractNumber,
                    StartDate = DateOnly.FromDateTime(request.StartDate),
                    EndDate = DateOnly.FromDateTime(request.EndDate),
                    Lolo20ftFee = request.Lolo20ftFee,
                    FreeDays = request.FreeDays,
                    Tier1MaxDay = request.Tier1MaxDay,
                    Tier1Fee = request.Tier1Fee,
                    Tier2MaxDay = request.Tier2MaxDay,
                    Tier2Fee = request.Tier2Fee,
                    Tier3Fee = request.Tier3Fee,
                    ReeferPowerFee = request.ReeferPowerFee,
                    InternalTransportFee = request.InternalTransportFee
                };

                await _contractsService.CreateContractAsync(contract, request.Lolo40ftFee, request.Lolo45ftFee);

                return Ok(new { message = "Thêm mới hợp đồng thành công" });
            }
            catch (AppException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi thêm mới hợp đồng: " + ex.Message);
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateContract(Guid id, [FromBody] UpdateContractRequest request)
        {
            try
            {
                var contract = new Contract
                {
                    ContractNumber = request.ContractNumber ?? string.Empty,
                    StartDate = request.StartDate.HasValue ? DateOnly.FromDateTime(request.StartDate.Value) : DateOnly.MinValue,
                    EndDate = request.EndDate.HasValue ? DateOnly.FromDateTime(request.EndDate.Value) : DateOnly.MinValue,
                    Lolo20ftFee = request.Lolo20ftFee ?? 0,
                    FreeDays = request.FreeDays ?? -1,
                    Tier1MaxDay = request.Tier1MaxDay ?? 0,
                    Tier1Fee = request.Tier1Fee ?? -1,
                    Tier2MaxDay = request.Tier2MaxDay ?? 0,
                    Tier2Fee = request.Tier2Fee ?? -1,
                    Tier3Fee = request.Tier3Fee ?? -1,
                    ReeferPowerFee = request.ReeferPowerFee ?? -1,
                    InternalTransportFee = request.InternalTransportFee ?? -1,
                    Status = request.Status
                };

                await _contractsService.UpdateContractAsync(id, contract, request.Lolo40ftFee, request.Lolo45ftFee);

                return Ok(new { message = "Cập nhật hợp đồng thành công" });
            }
            catch (AppException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi cập nhật hợp đồng: " + ex.Message);
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteContract(Guid id)
        {
            try
            {
                await _contractsService.DeleteContractAsync(id);

                return Ok(new { message = "Hủy hợp đồng thành công" });
            }
            catch (AppException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi xóa hợp đồng: " + ex.Message);
            }
        }
    }
}