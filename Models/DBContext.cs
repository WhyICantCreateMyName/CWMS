using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;

namespace CWMS_API.Models;

public partial class DBContext : DbContext
{
    public DBContext(DbContextOptions<DBContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Block> Blocks { get; set; }

    public virtual DbSet<BlockException> BlockExceptions { get; set; }

    public virtual DbSet<CargoType> CargoTypes { get; set; }

    public virtual DbSet<Container> Containers { get; set; }

    public virtual DbSet<Contract> Contracts { get; set; }

    public virtual DbSet<Customer> Customers { get; set; }

    public virtual DbSet<InventoryLedger> InventoryLedgers { get; set; }

    public virtual DbSet<InventoryLedgerDetail> InventoryLedgerDetails { get; set; }

    public virtual DbSet<Invoice> Invoices { get; set; }

    public virtual DbSet<InvoiceLine> InvoiceLines { get; set; }

    public virtual DbSet<Driver> Drivers { get; set; }

    public virtual DbSet<JobOrder> JobOrders { get; set; }

    public virtual DbSet<Role> Roles { get; set; }

    public virtual DbSet<User> Users { get; set; }

    public virtual DbSet<Vehicle> Vehicles { get; set; }

    public virtual DbSet<Yard> Yards { get; set; }
    public virtual DbSet<IotDevice> IotDevices { get; set; }
    public virtual DbSet<JobProgress> JobProgresses { get; set; }
    public virtual DbSet<ContainerEir> ContainerEirs { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Driver>(entity =>
        {
            entity.HasKey(e => e.DriverId).HasName("drivers_pkey");

            entity.ToTable("drivers");

            entity.Property(e => e.DriverId)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("driver_id");
            entity.Property(e => e.IsInternal)
                .HasDefaultValue(false)
                .HasColumnName("is_internal");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.FullName)
                .HasMaxLength(100)
                .HasColumnName("full_name");
            entity.Property(e => e.Phone)
                .HasMaxLength(20)
                .HasColumnName("phone");
            entity.Property(e => e.IdNumber)
                .HasMaxLength(20)
                .HasColumnName("id_number");
            entity.Property(e => e.VehicleId).HasColumnName("vehicle_id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("created_at");

            // Tài xế nội bộ → tài khoản user (nullable)
            entity.HasOne(d => d.User)
                .WithOne(u => u.Driver)
                .HasForeignKey<Driver>(d => d.UserId)
                .HasConstraintName("drivers_user_id_fkey");

            // Tài xế nội bộ → xe được giao (nullable, 1-1)
            entity.HasOne(d => d.Vehicle)
                .WithOne(v => v.Driver)
                .HasForeignKey<Driver>(d => d.VehicleId)
                .HasConstraintName("drivers_vehicle_id_fkey");
        });

        modelBuilder.Entity<Block>(entity =>
        {
            entity.HasKey(e => e.BlockId).HasName("blocks_pkey");

            entity.ToTable("blocks");

            entity.Property(e => e.BlockId).HasColumnName("block_id");
            entity.Property(e => e.BlockName)
                .HasMaxLength(10)
                .HasColumnName("block_name");
            entity.Property(e => e.MaxBays).HasColumnName("max_bays");
            entity.Property(e => e.MaxRows).HasColumnName("max_rows");
            entity.Property(e => e.MaxTiers).HasColumnName("max_tiers");
            entity.Property(e => e.Position).HasColumnName("position");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValueSql("'Active'::character varying")
                .HasColumnName("status");
            entity.Property(e => e.DefaultStackWeightLimit)
                .HasPrecision(10, 2)
                .HasColumnName("default_stack_weight_limit");
            entity.Property(e => e.PreferredSizeTeu)
                .HasPrecision(5, 2)
                .HasColumnName("preferred_size_teu");
            entity.Property(e => e.YardId).HasColumnName("yard_id");


            entity.HasOne(d => d.Yard).WithMany(p => p.Blocks)
                .HasForeignKey(d => d.YardId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("blocks_yard_id_fkey");
        });

        modelBuilder.Entity<BlockException>(entity =>
        {
            entity
                .HasNoKey()
                .ToTable("block_exceptions");

            entity.Property(e => e.BlockId).HasColumnName("block_id");
            entity.Property(e => e.FromBay).HasColumnName("from_bay");
            entity.Property(e => e.FromRow).HasColumnName("from_row");
            entity.Property(e => e.FromTier).HasColumnName("from_tier");
            entity.Property(e => e.ToBay).HasColumnName("to_bay");
            entity.Property(e => e.ToRow).HasColumnName("to_row");
            entity.Property(e => e.ToTier).HasColumnName("to_tier");
            entity.Property(e => e.WeightLimitOverride)
                .HasPrecision(10, 2)
                .HasColumnName("weight_limit_override");
            entity.Property(e => e.Type)
                .HasMaxLength(50)
                .HasColumnName("type");

            entity.HasOne(d => d.Block).WithMany()
                .HasForeignKey(d => d.BlockId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("block_exceptions_block_id_fkey");
        });

        modelBuilder.Entity<CargoType>(entity =>
        {
            entity.HasKey(e => e.TypeId).HasName("cargo_types_pkey");

            entity.ToTable("cargo_types");

            entity.Property(e => e.TypeId).HasColumnName("type_id");
            entity.Property(e => e.CreateAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("create_at");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValueSql("'Active'::character varying")
                .HasColumnName("status");
            entity.Property(e => e.Type)
                .HasMaxLength(255)
                .HasColumnName("type");
            entity.Property(e => e.MinTemperature)
                .HasPrecision(10, 2)
                .HasColumnName("min_temperature");
            entity.Property(e => e.MaxTemperature)
                .HasPrecision(10, 2)
                .HasColumnName("max_temperature");
            entity.Property(e => e.MinHumidity)
                .HasPrecision(10, 2)
                .HasColumnName("min_humidity");
            entity.Property(e => e.MaxHumidity)
                .HasPrecision(10, 2)
                .HasColumnName("max_humidity");
        });

        modelBuilder.Entity<Container>(entity =>
        {
            entity.HasKey(e => e.IsoCode).HasName("containers_pkey");

            entity.ToTable("containers");

            entity.Property(e => e.IsoCode)
                .HasMaxLength(11)
                .HasColumnName("iso_code");
            entity.Property(e => e.MaxPayload)
                .HasPrecision(10, 2)
                .HasColumnName("max_payload");
            entity.Property(e => e.SizeType)
                .HasMaxLength(10)
                .HasColumnName("size_type");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValueSql("'Active'::character varying")
                .HasColumnName("status");
            entity.Property(e => e.CreateAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("create_at");
            entity.Property(e => e.TareWeight)
                .HasPrecision(10, 2)
                .HasColumnName("tare_weight");
        });

        modelBuilder.Entity<Contract>(entity =>
        {
            entity.HasKey(e => e.ContractId).HasName("contracts_pkey");

            entity.ToTable("contracts");

            entity.HasIndex(e => e.ContractNumber, "contracts_contract_number_key").IsUnique();

            entity.Property(e => e.ContractId)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("contract_id");
            entity.Property(e => e.ContractNumber)
                .HasMaxLength(50)
                .HasColumnName("contract_number");
            entity.Property(e => e.CreateAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("create_at");
            entity.Property(e => e.CustomerId).HasColumnName("customer_id");
            entity.Property(e => e.EndDate).HasColumnName("end_date");
            entity.Property(e => e.FreeDays)
                .HasDefaultValue(7)
                .HasColumnName("free_days");
            entity.Property(e => e.Lolo20ftFee)
                .HasPrecision(15, 2)
                .HasColumnName("lolo_20ft_fee");
            entity.Property(e => e.Lolo40ft45ftFee)
                .HasPrecision(15, 2)
                .HasColumnName("lolo_40ft_45ft_fee");
            entity.Property(e => e.ReeferPowerFee)
                .HasPrecision(15, 2)
                .HasColumnName("reefer_power_fee");
            entity.Property(e => e.InternalTransportFee)
                .HasPrecision(15, 2)
                .HasDefaultValue(0m)
                .HasColumnName("internal_transport_fee");
            entity.Property(e => e.StartDate).HasColumnName("start_date");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValueSql("'Active'::character varying")
                .HasColumnName("status");
            entity.Property(e => e.Tier1Fee)
                .HasPrecision(15, 2)
                .HasColumnName("tier1_fee");
            entity.Property(e => e.Tier1MaxDay)
                .HasDefaultValue(14)
                .HasColumnName("tier1_max_day");
            entity.Property(e => e.Tier2Fee)
                .HasPrecision(15, 2)
                .HasColumnName("tier2_fee");
            entity.Property(e => e.Tier2MaxDay)
                .HasDefaultValue(30)
                .HasColumnName("tier2_max_day");
            entity.Property(e => e.Tier3Fee)
                .HasPrecision(15, 2)
                .HasColumnName("tier3_fee");

            entity.HasOne(d => d.Customer).WithMany(p => p.Contracts)
                .HasForeignKey(d => d.CustomerId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("contracts_customer_id_fkey");
        });

        modelBuilder.Entity<Customer>(entity =>
        {
            entity.HasKey(e => e.CustomerId).HasName("customers_pkey");

            entity.ToTable("customers");

            entity.HasIndex(e => e.TaxCode, "customers_tax_code_key").IsUnique();

            entity.Property(e => e.CustomerId)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("customer_id");
            entity.Property(e => e.CompanyName)
                .HasMaxLength(255)
                .HasColumnName("company_name");
            entity.Property(e => e.Email)
                .HasMaxLength(255)
                .HasColumnName("email");
            entity.Property(e => e.Phone)
                .HasMaxLength(20)
                .HasColumnName("phone");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValueSql("'Active'::character varying")
                .HasColumnName("status");
            entity.Property(e => e.TaxCode)
                .HasMaxLength(50)
                .HasColumnName("tax_code");
        });

        modelBuilder.Entity<InventoryLedger>(entity =>
        {
            entity.HasKey(e => e.LedgerId).HasName("inventory_ledger_pkey");

            entity.ToTable("inventory_ledger");

            entity.Property(e => e.LedgerId)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("ledger_id");
            entity.Property(e => e.CargoWeight)
                .HasPrecision(10, 2)
                .HasColumnName("cargo_weight");
            entity.Property(e => e.ContractId).HasColumnName("contract_id");
            entity.Property(e => e.GateInTime).HasColumnName("gate_in_time");
            entity.Property(e => e.GateOutTime).HasColumnName("gate_out_time");
            entity.Property(e => e.IsoCode)
                .HasMaxLength(11)
                .HasColumnName("iso_code");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasColumnName("status");
            entity.Property(e => e.TypeId).HasColumnName("type_id");
            entity.Property(e => e.StorageDeadline).HasColumnName("storage_deadline");

            entity.HasOne(d => d.Type).WithMany(p => p.InventoryLedgers)
                .HasForeignKey(d => d.TypeId)
                .HasConstraintName("inventory_ledger_type_id_fkey");

            entity.HasOne(d => d.Contract).WithMany(p => p.InventoryLedgers)
                .HasForeignKey(d => d.ContractId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("inventory_ledger_contract_id_fkey");

            entity.HasOne(d => d.IsoCodeNavigation).WithMany(p => p.InventoryLedgers)
                .HasForeignKey(d => d.IsoCode)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("inventory_ledger_iso_code_fkey");

            entity.Property(e => e.IsReefer)
                .HasDefaultValue(false)
                .HasColumnName("is_reefer");
        });

        modelBuilder.Entity<InventoryLedgerDetail>(entity =>
        {
            entity.HasKey(e => e.DetailId).HasName("inventory_ledger_details_pkey");

            entity.ToTable("inventory_ledger_details");

            entity.Property(e => e.DetailId)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("detail_id");
            entity.Property(e => e.LedgerId).HasColumnName("ledger_id");
            entity.Property(e => e.BlockId).HasColumnName("block_id");
            entity.Property(e => e.OccupiedPos)
                .HasColumnType("jsonb")
                .HasColumnName("occupied_pos");
            entity.Property(e => e.BlockedAround)
                .HasDefaultValue(false)
                .HasColumnName("blocked_around");
            entity.Property(e => e.JobId).HasColumnName("job_id");
            entity.Property(e => e.StartTime)
                .HasDefaultValueSql("timezone('utc', now())")
                .HasColumnName("start_time");
            entity.Property(e => e.EndTime).HasColumnName("end_time");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValueSql("'ACTIVE'::character varying")
                .HasColumnName("status");

            entity.HasOne(d => d.Ledger).WithMany(p => p.LedgerDetails)
                .HasForeignKey(d => d.LedgerId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("inventory_ledger_details_ledger_id_fkey");

            entity.HasOne(d => d.Block).WithMany(p => p.LedgerDetails)
                .HasForeignKey(d => d.BlockId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("inventory_ledger_details_block_id_fkey");


            entity.HasOne(d => d.Job).WithMany()
                .HasForeignKey(d => d.JobId)
                .HasConstraintName("inventory_ledger_details_job_id_fkey");
        });


        modelBuilder.Entity<Invoice>(entity =>
        {
            entity.HasKey(e => e.InvoiceId).HasName("invoices_pkey");

            entity.ToTable("invoices");

            entity.HasIndex(e => e.InvoiceNumber, "invoices_invoice_number_key").IsUnique();

            entity.Property(e => e.InvoiceId)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("invoice_id");
            entity.Property(e => e.ContractId).HasColumnName("contract_id");
            entity.Property(e => e.CreateAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("create_at");
            entity.Property(e => e.DueDate).HasColumnName("due_date");
            entity.Property(e => e.InvoiceNumber)
                .HasMaxLength(50)
                .HasColumnName("invoice_number");
            entity.Property(e => e.IssueDate)
                .HasDefaultValueSql("CURRENT_DATE")
                .HasColumnName("issue_date");
            entity.Property(e => e.PdfUrl)
                .HasMaxLength(500)
                .HasColumnName("pdf_url");
            entity.Property(e => e.PeriodEnd).HasColumnName("period_end");
            entity.Property(e => e.PeriodStart).HasColumnName("period_start");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValueSql("'DRAFT'::character varying")
                .HasColumnName("status");
            entity.Property(e => e.Subtotal)
                .HasPrecision(15, 2)
                .HasColumnName("subtotal");
            entity.Property(e => e.TotalAmount)
                .HasPrecision(15, 2)
                .HasColumnName("total_amount");
            entity.Property(e => e.VatAmount)
                .HasPrecision(15, 2)
                .HasColumnName("vat_amount");
            entity.Property(e => e.VatRate)
                .HasPrecision(5, 2)
                .HasDefaultValueSql("8.00")
                .HasColumnName("vat_rate");

            entity.HasOne(d => d.Contract).WithMany(p => p.Invoices)
                .HasForeignKey(d => d.ContractId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("invoices_contract_id_fkey");
        });

        modelBuilder.Entity<InvoiceLine>(entity =>
        {
            entity.HasKey(e => e.LineId).HasName("invoice_lines_pkey");

            entity.ToTable("invoice_lines");

            entity.Property(e => e.LineId)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("line_id");
            entity.Property(e => e.ChargeType)
                .HasMaxLength(50)
                .HasColumnName("charge_type");
            entity.Property(e => e.Description)
                .HasMaxLength(255)
                .HasColumnName("description");
            entity.Property(e => e.InvoiceId).HasColumnName("invoice_id");
            entity.Property(e => e.IsoCode)
                .HasMaxLength(11)
                .HasColumnName("iso_code");
            entity.Property(e => e.LedgerId).HasColumnName("ledger_id");
            entity.Property(e => e.Quantity)
                .HasPrecision(10, 2)
                .HasColumnName("quantity");
            entity.Property(e => e.TotalPrice)
                .HasPrecision(15, 2)
                .HasColumnName("total_price");
            entity.Property(e => e.UnitPrice)
                .HasPrecision(15, 2)
                .HasColumnName("unit_price");

            entity.HasOne(d => d.Invoice).WithMany(p => p.InvoiceLines)
                .HasForeignKey(d => d.InvoiceId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("invoice_lines_invoice_id_fkey");
        });

        modelBuilder.Entity<JobOrder>(entity =>
        {
            entity.HasKey(e => e.JobId).HasName("job_orders_pkey");

            entity.ToTable("job_orders");

            entity.Navigation(e => e.JobProgresses).AutoInclude();

            entity.Property(e => e.JobId)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("job_id");
            entity.Property(e => e.CompletedAt).HasColumnName("completed_at");
            entity.Property(e => e.DriverId).HasColumnName("driver_id");
            entity.Property(e => e.EPodUrl)
                .HasMaxLength(500)
                .HasColumnName("e_pod_url");
            entity.Property(e => e.IsoCode)
                .HasMaxLength(11)
                .HasColumnName("iso_code");
            entity.Property(e => e.JobType)
                .HasMaxLength(20)
                .HasColumnName("job_type");
            entity.Property(e => e.YardId).HasColumnName("yard_id");
            entity.Property(e => e.BlockId).HasColumnName("block_id");
            entity.Property(e => e.CreateAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("create_at");
            entity.Property(e => e.ContractId).HasColumnName("contract_id");
            entity.Property(e => e.TypeId).HasColumnName("type_id");
            entity.Property(e => e.CargoWeight)
                .HasPrecision(10, 2)
                .HasColumnName("cargo_weight");
            entity.Property(e => e.OccupiedPos)
                .HasColumnType("jsonb")
                .HasColumnName("occupied_pos");
            entity.Property(e => e.VerificationCode)
                .HasColumnName("verification_code");
            entity.Property(e => e.SealNo)
                .HasColumnName("seal_no");

            entity.Property(e => e.StartLat)
                .HasPrecision(10, 8)
                .HasColumnName("start_lat");
            entity.Property(e => e.StartLng)
                .HasPrecision(11, 8)
                .HasColumnName("start_lng");
            entity.Property(e => e.StartName)
                .HasMaxLength(255)
                .HasColumnName("start_name");
            entity.Property(e => e.EndLat)
                .HasPrecision(10, 8)
                .HasColumnName("end_lat");
            entity.Property(e => e.EndLng)
                .HasPrecision(11, 8)
                .HasColumnName("end_lng");
            entity.Property(e => e.EndName)
                .HasMaxLength(255)
                .HasColumnName("end_name");
            entity.Property(e => e.RouteGeometry)
                .HasColumnName("route_geometry");
            entity.Property(e => e.RouteDistanceM)
                .HasColumnName("route_distance_m");
            entity.Property(e => e.StorageDeadline)
                .HasColumnName("storage_deadline");

            entity.HasOne(d => d.Type).WithMany(p => p.JobOrders)
                .HasForeignKey(d => d.TypeId)
                .HasConstraintName("job_orders_type_id_fkey");

            // driver_id → drivers (supertype: nội bộ hoặc T3)
            entity.HasOne(d => d.Driver).WithMany(p => p.JobOrders)
                .HasForeignKey(d => d.DriverId)
                .HasConstraintName("job_orders_driver_id_fkey");

            entity.HasOne(d => d.IsoCodeNavigation).WithMany(p => p.JobOrders)
                .HasForeignKey(d => d.IsoCode)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("job_orders_iso_code_fkey");


            entity.HasOne(d => d.Yard).WithMany()
                .HasForeignKey(d => d.YardId)
                .HasConstraintName("job_orders_yard_id_fkey");

            entity.HasOne(d => d.Block).WithMany()
                .HasForeignKey(d => d.BlockId)
                .HasConstraintName("job_orders_block_id_fkey");

            entity.HasOne(d => d.Contract).WithMany()
                .HasForeignKey(d => d.ContractId)
                .HasConstraintName("job_orders_contract_id_fkey");

            entity.Property(e => e.IsReefer)
                .HasDefaultValue(false)
                .HasColumnName("is_reefer");
        });

        modelBuilder.Entity<Role>(entity =>
        {
            entity.HasKey(e => e.RoleId).HasName("roles_pkey");

            entity.ToTable("roles");

            entity.HasIndex(e => e.RoleName, "roles_role_name_key").IsUnique();

            entity.Property(e => e.RoleId).HasColumnName("role_id");
            entity.Property(e => e.RoleName)
                .HasMaxLength(50)
                .HasColumnName("role_name");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.UserId).HasName("users_pkey");

            entity.ToTable("users");

            entity.HasIndex(e => e.Username, "users_username_key").IsUnique();

            entity.Property(e => e.UserId)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("user_id");
            entity.Property(e => e.CreateAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("create_at");
            entity.Property(e => e.Email)
                .HasMaxLength(255)
                .HasColumnName("email");
            entity.Property(e => e.FullName)
                .HasMaxLength(100)
                .HasColumnName("full_name");
            entity.Property(e => e.PasswordHash)
                .HasMaxLength(255)
                .HasColumnName("password_hash");
            entity.Property(e => e.Phone)
                .HasMaxLength(20)
                .HasColumnName("phone");
            entity.Property(e => e.RoleId).HasColumnName("role_id");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValueSql("'Active'::character varying")
                .HasColumnName("status");
            entity.Property(e => e.Username)
                .HasMaxLength(50)
                .HasColumnName("username");

            entity.Property(e => e.DeviceToken)
                .HasColumnName("device_token");

            entity.HasOne(d => d.Role).WithMany(p => p.Users)
                .HasForeignKey(d => d.RoleId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("users_role_id_fkey");
        });

        modelBuilder.Entity<Vehicle>(entity =>
        {
            entity.HasKey(e => e.VehicleId).HasName("vehicles_pkey");

            entity.ToTable("vehicles");

            entity.HasIndex(e => e.LicensePlate, "vehicles_license_plate_key").IsUnique();

            entity.Property(e => e.VehicleId).HasColumnName("vehicle_id");
            entity.Property(e => e.LicensePlate)
                .HasMaxLength(20)
                .HasColumnName("license_plate");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValueSql("'Active'::character varying")
                .HasColumnName("status");
            entity.Property(e => e.CreateAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("create_at");
            entity.Property(e => e.VehicleType)
                .HasMaxLength(50)
                .HasColumnName("vehicle_type");

            // driver_id đã chuyển sang drivers.vehicle_id (FK đảo chiều)
            // Vehicle không còn trực tiếp trỏ vào drivers
        });

        modelBuilder.Entity<Yard>(entity =>
        {
            entity.HasKey(e => e.YardId).HasName("yards_pkey");

            entity.ToTable("yards");

            entity.Property(e => e.YardId).HasColumnName("yard_id");
            entity.Property(e => e.Address)
                .HasMaxLength(255)
                .HasColumnName("address");
            entity.Property(e => e.Relative2dMapUrl)
                .HasColumnType("character varying")
                .HasColumnName("relative_2d_map_url");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValueSql("'Active'::character varying")
                .HasColumnName("status");
            entity.Property(e => e.YardName)
                .HasMaxLength(255)
                .HasColumnName("yard_name");

            entity.Property(e => e.Latitude)
                .HasPrecision(10, 8)
                .HasColumnName("latitude");

            entity.Property(e => e.Longitude)
                .HasPrecision(11, 8)
                .HasColumnName("longitude");
        });

        modelBuilder.Entity<IotDevice>(entity =>
        {
            entity.HasKey(e => e.MacAddress).HasName("iot_devices_pkey");
            entity.ToTable("iot_devices");
            entity.Property(e => e.MacAddress).HasColumnName("mac_address");
            entity.Property(e => e.DeviceName).HasColumnName("device_name");
            entity.Property(e => e.Status).HasColumnName("status").HasDefaultValue("AVAILABLE");
            entity.Property(e => e.LastSeen)
                .HasColumnName("last_seen")
                .HasDefaultValueSql("timezone('utc', now())");
            entity.Property(e => e.ContainerIsoCode).HasColumnName("container_iso_code");

            entity.HasOne(d => d.Container).WithMany()
                .HasForeignKey(d => d.ContainerIsoCode)
                .HasConstraintName("fk_iot_devices_container");
        });

        modelBuilder.Entity<JobProgress>(entity =>
        {
            entity.HasKey(e => e.ProgressId).HasName("job_progress_pkey");
            entity.ToTable("job_progress");
            entity.Property(e => e.ProgressId)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("progress_id");
            entity.Property(e => e.JobId).HasColumnName("job_id");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasColumnName("status");
            entity.Property(e => e.CompletedAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("completed_at");

            entity.HasOne(d => d.Job).WithMany(p => p.JobProgresses)
                .HasForeignKey(d => d.JobId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("job_progress_job_id_fkey");
        });

        modelBuilder.Entity<ContainerEir>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("container_eirs_pkey");
            entity.ToTable("container_eirs");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.IsoCode)
                .HasMaxLength(50)
                .HasColumnName("iso_code");
            entity.Property(e => e.Description)
                .HasColumnName("description");
            entity.Property(e => e.DamageType)
                .HasMaxLength(50)
                .HasColumnName("damage_type");
            entity.Property(e => e.ImageUrl)
                .HasColumnName("image_url");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("created_at");

            entity.HasOne(d => d.Container).WithMany()
                .HasForeignKey(d => d.IsoCode)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("container_eirs_iso_code_fkey");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
