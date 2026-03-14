using Microsoft.EntityFrameworkCore;

namespace CWMS_API.Models
{
    public class DBContext : DbContext
    {
        public DBContext(DbContextOptions<DBContext> options) : base(options)
        {
        }

        public DbSet<Role> Roles { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<Block> Blocks { get; set; }
        public DbSet<InventoryLedger> InventoryLedgers { get; set; }

        public DbSet<Yard> Yards { get; set; }
        public DbSet<Vehicle> Vehicles { get; set; }
        public DbSet<CargoType> CargoTypes { get; set; }
        public DbSet<Container> Containers { get; set; }

        public DbSet<Customer> Customers { get; set; }
        public DbSet<Contract> Contracts { get; set; }
        public DbSet<Invoice> Invoices { get; set; }
        public DbSet<InvoiceLine> InvoiceLines { get; set; }

        public DbSet<JobOrder> JobOrders { get; set; }

        //protected override void OnModelCreating(ModelBuilder modelBuilder)
        //{
        //    base.OnModelCreating(modelBuilder);

        //    modelBuilder.HasPostgresExtension("postgis");
        //    modelBuilder.HasPostgresExtension("postgis_sfcgal");

        //    modelBuilder.HasPostgresExtension("uuid-ossp");

        //    modelBuilder.Entity<Role>(entity =>
        //    {
        //        entity.HasIndex(e => e.RoleName).IsUnique();
        //    });

        //    modelBuilder.Entity<User>(entity =>
        //    {
        //        entity.HasIndex(e => e.Username).IsUnique();

        //        entity.Property(e => e.UserId)
        //              .HasDefaultValueSql("gen_random_uuid()");

        //        entity.Property(e => e.Status)
        //              .HasDefaultValue(true);

        //        entity.Property(e => e.CreateAt)
        //              .HasDefaultValueSql("NOW()");
        //    });

        //    modelBuilder.Entity<Block>(entity =>
        //    {
        //        entity.HasKey(e => e.BlockId);
        //        entity.HasIndex(e => new { e.BlockName, e.YardId }).IsUnique();

        //        // Khai báo cột Shape là kiểu jsonb
        //        entity.Property(e => e.Shape)
        //        .HasColumnType("jsonb");
        //    });

        //    modelBuilder.Entity<InventoryLedger>(entity =>
        //    {
        //        entity.HasKey(e => e.LedgerId);
        //        entity.Property(e => e.LedgerId)
        //              .HasDefaultValueSql("gen_random_uuid()");

        //        entity.Property(e => e.OccupiedPos)
        //              .HasColumnType("geometry(POINTZ)");

        //        entity.HasOne<Block>()
        //              .WithMany()
        //              .HasForeignKey(e => e.BlockId)
        //              .OnDelete(DeleteBehavior.Restrict);

        //        entity.HasIndex(e => e.IsoCode);
        //        entity.HasIndex(e => e.GateInTime);
        //    });
        //}
    }
}
