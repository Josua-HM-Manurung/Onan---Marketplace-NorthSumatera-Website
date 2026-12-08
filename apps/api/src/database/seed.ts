import { hash } from "bcryptjs";
import { AppDataSource } from "./data-source";
import { DEMO_ACCOUNTS, runDemoSeed } from "./seeds/demo-seed";
import { findPhoto } from "./seeds/photos";

async function main() {
  await AppDataSource.initialize();
  const password = process.env.DEMO_PASSWORD || "horas123";
  const usePhotos = process.env.SEED_PHOTOS !== "false";
  console.log(usePhotos ? "🔎 Mencari foto produk di Wikimedia Commons (butuh internet, ±1 menit)…" : "Foto produk dilewati (SEED_PHOTOS=false).");
  await runDemoSeed({
    db: AppDataSource,
    password,
    hashPassword: (value) => hash(value, 10),
    findPhoto: usePhotos ? findPhoto : async () => null,
    log: (message) => console.log(message),
  });
  console.log(`\n✅ Seed selesai. Semua akun memakai password: ${password}
   Pembeli : ${DEMO_ACCOUNTS.buyer.email}
   Penjual : ${DEMO_ACCOUNTS.seller.email} (Rumah Tenun Horas)
   Admin   : ${DEMO_ACCOUNTS.admin.email}`);
  await AppDataSource.destroy();
}

main().catch((error) => {
  console.error("❌ Seed gagal:", error);
  process.exitCode = 1;
});
