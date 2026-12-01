using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CWMS_API.Migrations
{
    /// <inheritdoc />
    public partial class InitialSync : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "cargo_types",
                columns: table => new
                {
                    type_id = table.Column<short>(type: "smallint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    type = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true, defaultValueSql: "'Active'::character varying"),
                    create_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true, defaultValueSql: "now()"),
                    min_temperature = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    max_temperature = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    min_humidity = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    max_humidity = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("cargo_types_pkey", x => x.type_id);
                });

            migrationBuilder.CreateTable(
                name: "containers",
                columns: table => new
                {
                    iso_code = table.Column<string>(type: "character varying(11)", maxLength: 11, nullable: false),
                    size_type = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    max_payload = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    state = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true, defaultValueSql: "'Active'::character varying"),
                    create_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()"),
                    tare_weight = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("containers_pkey", x => x.iso_code);
                });

            migrationBuilder.CreateTable(
                name: "customers",
                columns: table => new
                {
                    customer_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: true),
                    phone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    company_name = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    tax_code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true, defaultValueSql: "'Active'::character varying")
                },
                constraints: table =>
                {
                    table.PrimaryKey("customers_pkey", x => x.customer_id);
                });

            migrationBuilder.CreateTable(
                name: "roles",
                columns: table => new
                {
                    role_id = table.Column<short>(type: "smallint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    role_name = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("roles_pkey", x => x.role_id);
                });

            migrationBuilder.CreateTable(
                name: "vehicles",
                columns: table => new
                {
                    vehicle_id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    license_plate = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    vehicle_type = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    is_internal = table.Column<bool>(type: "boolean", nullable: true, defaultValue: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true, defaultValueSql: "'Active'::character varying"),
                    create_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("vehicles_pkey", x => x.vehicle_id);
                });

            migrationBuilder.CreateTable(
                name: "yards",
                columns: table => new
                {
                    yard_id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    yard_name = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    address = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true, defaultValueSql: "'Active'::character varying"),
                    relative_2d_map_url = table.Column<string>(type: "character varying", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("yards_pkey", x => x.yard_id);
                });

            migrationBuilder.CreateTable(
                name: "iot_devices",
                columns: table => new
                {
                    mac_address = table.Column<string>(type: "text", nullable: false),
                    device_name = table.Column<string>(type: "text", nullable: true),
                    status = table.Column<string>(type: "text", nullable: false, defaultValue: "AVAILABLE"),
                    last_seen = table.Column<DateTime>(type: "timestamp with time zone", nullable: true, defaultValueSql: "timezone('utc', now())"),
                    container_iso_code = table.Column<string>(type: "character varying(11)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("iot_devices_pkey", x => x.mac_address);
                    table.ForeignKey(
                        name: "fk_iot_devices_container",
                        column: x => x.container_iso_code,
                        principalTable: "containers",
                        principalColumn: "iso_code");
                });

            migrationBuilder.CreateTable(
                name: "contracts",
                columns: table => new
                {
                    contract_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    customer_id = table.Column<Guid>(type: "uuid", nullable: false),
                    contract_number = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: false),
                    end_date = table.Column<DateOnly>(type: "date", nullable: false),
                    lolo_20ft_fee = table.Column<decimal>(type: "numeric(15,2)", precision: 15, scale: 2, nullable: false),
                    lolo_40ft_45ft_fee = table.Column<decimal>(type: "numeric(15,2)", precision: 15, scale: 2, nullable: false),
                    free_days = table.Column<int>(type: "integer", nullable: false, defaultValue: 7),
                    tier1_max_day = table.Column<int>(type: "integer", nullable: false, defaultValue: 14),
                    tier1_fee = table.Column<decimal>(type: "numeric(15,2)", precision: 15, scale: 2, nullable: false),
                    tier2_max_day = table.Column<int>(type: "integer", nullable: false, defaultValue: 30),
                    tier2_fee = table.Column<decimal>(type: "numeric(15,2)", precision: 15, scale: 2, nullable: false),
                    tier3_fee = table.Column<decimal>(type: "numeric(15,2)", precision: 15, scale: 2, nullable: false),
                    reefer_power_fee = table.Column<decimal>(type: "numeric(15,2)", precision: 15, scale: 2, nullable: false),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true, defaultValueSql: "'Active'::character varying"),
                    create_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("contracts_pkey", x => x.contract_id);
                    table.ForeignKey(
                        name: "contracts_customer_id_fkey",
                        column: x => x.customer_id,
                        principalTable: "customers",
                        principalColumn: "customer_id");
                });

            migrationBuilder.CreateTable(
                name: "users",
                columns: table => new
                {
                    user_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    username = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    password_hash = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    role_id = table.Column<short>(type: "smallint", nullable: false),
                    full_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    phone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    license_class = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: true),
                    email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    create_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true, defaultValueSql: "now()"),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true, defaultValueSql: "'Active'::character varying"),
                    device_token = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("users_pkey", x => x.user_id);
                    table.ForeignKey(
                        name: "users_role_id_fkey",
                        column: x => x.role_id,
                        principalTable: "roles",
                        principalColumn: "role_id");
                });

            migrationBuilder.CreateTable(
                name: "blocks",
                columns: table => new
                {
                    block_id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    block_name = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    default_stack_weight_limit = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    yard_id = table.Column<int>(type: "integer", nullable: false),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true, defaultValueSql: "'Active'::character varying"),
                    max_rows = table.Column<int>(type: "integer", nullable: false),
                    max_bays = table.Column<int>(type: "integer", nullable: false),
                    max_tiers = table.Column<int>(type: "integer", nullable: false),
                    preferred_size_teu = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                    position = table.Column<List<int>>(type: "integer[]", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("blocks_pkey", x => x.block_id);
                    table.ForeignKey(
                        name: "blocks_yard_id_fkey",
                        column: x => x.yard_id,
                        principalTable: "yards",
                        principalColumn: "yard_id");
                });

            migrationBuilder.CreateTable(
                name: "invoices",
                columns: table => new
                {
                    invoice_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    invoice_number = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    contract_id = table.Column<Guid>(type: "uuid", nullable: false),
                    customer_id = table.Column<Guid>(type: "uuid", nullable: false),
                    period_start = table.Column<DateOnly>(type: "date", nullable: false),
                    period_end = table.Column<DateOnly>(type: "date", nullable: false),
                    issue_date = table.Column<DateOnly>(type: "date", nullable: false, defaultValueSql: "CURRENT_DATE"),
                    due_date = table.Column<DateOnly>(type: "date", nullable: false),
                    subtotal = table.Column<decimal>(type: "numeric(15,2)", precision: 15, scale: 2, nullable: false),
                    vat_rate = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true, defaultValueSql: "8.00"),
                    vat_amount = table.Column<decimal>(type: "numeric(15,2)", precision: 15, scale: 2, nullable: false),
                    total_amount = table.Column<decimal>(type: "numeric(15,2)", precision: 15, scale: 2, nullable: false),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true, defaultValueSql: "'Draft'::character varying"),
                    pdf_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    create_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("invoices_pkey", x => x.invoice_id);
                    table.ForeignKey(
                        name: "invoices_contract_id_fkey",
                        column: x => x.contract_id,
                        principalTable: "contracts",
                        principalColumn: "contract_id");
                    table.ForeignKey(
                        name: "invoices_customer_id_fkey",
                        column: x => x.customer_id,
                        principalTable: "customers",
                        principalColumn: "customer_id");
                });

            migrationBuilder.CreateTable(
                name: "block_exceptions",
                columns: table => new
                {
                    block_id = table.Column<int>(type: "integer", nullable: false),
                    from_bay = table.Column<int>(type: "integer", nullable: true),
                    to_bay = table.Column<int>(type: "integer", nullable: true),
                    from_row = table.Column<int>(type: "integer", nullable: true),
                    to_row = table.Column<int>(type: "integer", nullable: true),
                    from_tier = table.Column<int>(type: "integer", nullable: true),
                    to_tier = table.Column<int>(type: "integer", nullable: true),
                    weight_limit_override = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    type = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true)
                },
                constraints: table =>
                {
                    table.ForeignKey(
                        name: "block_exceptions_block_id_fkey",
                        column: x => x.block_id,
                        principalTable: "blocks",
                        principalColumn: "block_id");
                });

            migrationBuilder.CreateTable(
                name: "job_orders",
                columns: table => new
                {
                    job_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    driver_id = table.Column<Guid>(type: "uuid", nullable: true),
                    vehicle_id = table.Column<int>(type: "integer", nullable: true),
                    yard_id = table.Column<int>(type: "integer", nullable: true),
                    block_id = table.Column<int>(type: "integer", nullable: true),
                    job_type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true, defaultValueSql: "'Pending'::character varying"),
                    e_pod_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    contract_id = table.Column<Guid>(type: "uuid", nullable: true),
                    VerificationCode = table.Column<string>(type: "text", nullable: true),
                    cargo_weight = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    occupied_pos = table.Column<string>(type: "jsonb", nullable: true),
                    completed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    create_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()"),
                    iso_code = table.Column<string>(type: "character varying(11)", maxLength: 11, nullable: false),
                    is_reefer = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    type_id = table.Column<short>(type: "smallint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("job_orders_pkey", x => x.job_id);
                    table.ForeignKey(
                        name: "job_orders_block_id_fkey",
                        column: x => x.block_id,
                        principalTable: "blocks",
                        principalColumn: "block_id");
                    table.ForeignKey(
                        name: "job_orders_contract_id_fkey",
                        column: x => x.contract_id,
                        principalTable: "contracts",
                        principalColumn: "contract_id");
                    table.ForeignKey(
                        name: "job_orders_driver_id_fkey",
                        column: x => x.driver_id,
                        principalTable: "users",
                        principalColumn: "user_id");
                    table.ForeignKey(
                        name: "job_orders_iso_code_fkey",
                        column: x => x.iso_code,
                        principalTable: "containers",
                        principalColumn: "iso_code");
                    table.ForeignKey(
                        name: "job_orders_type_id_fkey",
                        column: x => x.type_id,
                        principalTable: "cargo_types",
                        principalColumn: "type_id");
                    table.ForeignKey(
                        name: "job_orders_vehicle_id_fkey",
                        column: x => x.vehicle_id,
                        principalTable: "vehicles",
                        principalColumn: "vehicle_id");
                    table.ForeignKey(
                        name: "job_orders_yard_id_fkey",
                        column: x => x.yard_id,
                        principalTable: "yards",
                        principalColumn: "yard_id");
                });

            migrationBuilder.CreateTable(
                name: "invoice_lines",
                columns: table => new
                {
                    line_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    invoice_id = table.Column<Guid>(type: "uuid", nullable: false),
                    ledger_id = table.Column<Guid>(type: "uuid", nullable: true),
                    iso_code = table.Column<string>(type: "character varying(11)", maxLength: 11, nullable: false),
                    charge_type = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    description = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: true),
                    quantity = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    unit_price = table.Column<decimal>(type: "numeric(15,2)", precision: 15, scale: 2, nullable: false),
                    total_price = table.Column<decimal>(type: "numeric(15,2)", precision: 15, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("invoice_lines_pkey", x => x.line_id);
                    table.ForeignKey(
                        name: "invoice_lines_invoice_id_fkey",
                        column: x => x.invoice_id,
                        principalTable: "invoices",
                        principalColumn: "invoice_id");
                });

            migrationBuilder.CreateTable(
                name: "inventory_ledger",
                columns: table => new
                {
                    ledger_id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    block_id = table.Column<int>(type: "integer", nullable: false),
                    yard_id = table.Column<int>(type: "integer", nullable: true),
                    is_reefer = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    type_id = table.Column<short>(type: "smallint", nullable: true),
                    job_id = table.Column<Guid>(type: "uuid", nullable: true),
                    gate_in_time = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    gate_out_time = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    blocked_bay = table.Column<int>(type: "integer", nullable: true),
                    occupied_pos = table.Column<string>(type: "jsonb", nullable: true),
                    contract_id = table.Column<Guid>(type: "uuid", nullable: false),
                    cargo_weight = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    iso_code = table.Column<string>(type: "character varying(11)", maxLength: 11, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("inventory_ledger_pkey", x => x.ledger_id);
                    table.ForeignKey(
                        name: "inventory_ledger_block_id_fkey",
                        column: x => x.block_id,
                        principalTable: "blocks",
                        principalColumn: "block_id");
                    table.ForeignKey(
                        name: "inventory_ledger_contract_id_fkey",
                        column: x => x.contract_id,
                        principalTable: "contracts",
                        principalColumn: "contract_id");
                    table.ForeignKey(
                        name: "inventory_ledger_iso_code_fkey",
                        column: x => x.iso_code,
                        principalTable: "containers",
                        principalColumn: "iso_code");
                    table.ForeignKey(
                        name: "inventory_ledger_job_id_fkey",
                        column: x => x.job_id,
                        principalTable: "job_orders",
                        principalColumn: "job_id");
                    table.ForeignKey(
                        name: "inventory_ledger_type_id_fkey",
                        column: x => x.type_id,
                        principalTable: "cargo_types",
                        principalColumn: "type_id");
                    table.ForeignKey(
                        name: "inventory_ledger_yard_id_fkey",
                        column: x => x.yard_id,
                        principalTable: "yards",
                        principalColumn: "yard_id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_block_exceptions_block_id",
                table: "block_exceptions",
                column: "block_id");

            migrationBuilder.CreateIndex(
                name: "IX_blocks_yard_id",
                table: "blocks",
                column: "yard_id");

            migrationBuilder.CreateIndex(
                name: "contracts_contract_number_key",
                table: "contracts",
                column: "contract_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_contracts_customer_id",
                table: "contracts",
                column: "customer_id");

            migrationBuilder.CreateIndex(
                name: "customers_tax_code_key",
                table: "customers",
                column: "tax_code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_block_id",
                table: "inventory_ledger",
                column: "block_id");

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_contract_id",
                table: "inventory_ledger",
                column: "contract_id");

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_iso_code",
                table: "inventory_ledger",
                column: "iso_code");

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_job_id",
                table: "inventory_ledger",
                column: "job_id");

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_type_id",
                table: "inventory_ledger",
                column: "type_id");

            migrationBuilder.CreateIndex(
                name: "IX_inventory_ledger_yard_id",
                table: "inventory_ledger",
                column: "yard_id");

            migrationBuilder.CreateIndex(
                name: "IX_invoice_lines_invoice_id",
                table: "invoice_lines",
                column: "invoice_id");

            migrationBuilder.CreateIndex(
                name: "invoices_invoice_number_key",
                table: "invoices",
                column: "invoice_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_invoices_contract_id",
                table: "invoices",
                column: "contract_id");

            migrationBuilder.CreateIndex(
                name: "IX_invoices_customer_id",
                table: "invoices",
                column: "customer_id");

            migrationBuilder.CreateIndex(
                name: "IX_iot_devices_container_iso_code",
                table: "iot_devices",
                column: "container_iso_code");

            migrationBuilder.CreateIndex(
                name: "IX_job_orders_block_id",
                table: "job_orders",
                column: "block_id");

            migrationBuilder.CreateIndex(
                name: "IX_job_orders_contract_id",
                table: "job_orders",
                column: "contract_id");

            migrationBuilder.CreateIndex(
                name: "IX_job_orders_driver_id",
                table: "job_orders",
                column: "driver_id");

            migrationBuilder.CreateIndex(
                name: "IX_job_orders_iso_code",
                table: "job_orders",
                column: "iso_code");

            migrationBuilder.CreateIndex(
                name: "IX_job_orders_type_id",
                table: "job_orders",
                column: "type_id");

            migrationBuilder.CreateIndex(
                name: "IX_job_orders_vehicle_id",
                table: "job_orders",
                column: "vehicle_id");

            migrationBuilder.CreateIndex(
                name: "IX_job_orders_yard_id",
                table: "job_orders",
                column: "yard_id");

            migrationBuilder.CreateIndex(
                name: "roles_role_name_key",
                table: "roles",
                column: "role_name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_users_role_id",
                table: "users",
                column: "role_id");

            migrationBuilder.CreateIndex(
                name: "users_username_key",
                table: "users",
                column: "username",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "vehicles_license_plate_key",
                table: "vehicles",
                column: "license_plate",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "block_exceptions");

            migrationBuilder.DropTable(
                name: "inventory_ledger");

            migrationBuilder.DropTable(
                name: "invoice_lines");

            migrationBuilder.DropTable(
                name: "iot_devices");

            migrationBuilder.DropTable(
                name: "job_orders");

            migrationBuilder.DropTable(
                name: "invoices");

            migrationBuilder.DropTable(
                name: "blocks");

            migrationBuilder.DropTable(
                name: "users");

            migrationBuilder.DropTable(
                name: "containers");

            migrationBuilder.DropTable(
                name: "cargo_types");

            migrationBuilder.DropTable(
                name: "vehicles");

            migrationBuilder.DropTable(
                name: "contracts");

            migrationBuilder.DropTable(
                name: "yards");

            migrationBuilder.DropTable(
                name: "roles");

            migrationBuilder.DropTable(
                name: "customers");
        }
    }
}
