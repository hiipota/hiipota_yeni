const fs = require("fs");
const file = "src/app/api/movements/my-status/route.ts";
let content = fs.readFileSync(file, "utf8");
content = content.replace(/    \/\/ EYer Admin ise her zaman grebilsin[\s\S]*?return NextResponse\.json\(\{ taskCount: 1 \}\); \/\/ Her zaman gster\s+}/, "");
// Just to be safe and handle encoding differences:
content = content.replace(/    \/\/ E.*?Admin ise her zaman g.*?rebilsin[\s\S]*?return NextResponse\.json\(\{ taskCount: 1 \}\); \/\/ Her zaman g.*?ster\s+}/, "");
fs.writeFileSync(file, content, "utf8");
