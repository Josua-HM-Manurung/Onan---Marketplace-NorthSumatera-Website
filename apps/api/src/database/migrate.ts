import { AppDataSource } from "./data-source";

async function main() {
  await AppDataSource.initialize();
  const applied = await AppDataSource.runMigrations({ transaction: "each" });
  console.log(applied.length ? `✅ ${applied.length} migrasi diterapkan.` : "✅ Database sudah up to date.");
  await AppDataSource.destroy();
}

main().catch((error) => {
  console.error("❌ Migrasi gagal:", error);
  process.exitCode = 1;
});
