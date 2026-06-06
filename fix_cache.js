const fs = require("fs");
const file = "src/components/LinkProgressListener.tsx";
let content = fs.readFileSync(file, "utf8");
content = content.replace(/fetch\("\/api\/admin\/tenant-settings"\)/, "fetch(\"/api/admin/tenant-settings\", { cache: \"no-store\" })");
fs.writeFileSync(file, content, "utf8");
