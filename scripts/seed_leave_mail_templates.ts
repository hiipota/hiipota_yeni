import { ensureSystemLeaveMailTemplates } from "../src/lib/mail-template-resolver";

async function main() {
  await ensureSystemLeaveMailTemplates();
  console.log("Leave mail templates seeded (SYSTEM tenant).");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
