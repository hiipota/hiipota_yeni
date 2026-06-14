const fs = require("fs");
const path = require("path");

function walk(dir, files = []) {
  const list = fs.readdirSync(dir);
  for (let file of list) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      if (!filePath.includes("node_modules") && !filePath.includes(".next")) {
        walk(filePath, files);
      }
    } else {
      if (filePath.endsWith(".ts") || filePath.endsWith(".tsx") || filePath.endsWith(".json") || filePath.endsWith(".md")) {
        files.push(filePath);
      }
    }
  }
  return files;
}

const allFiles = [...walk("./src"), ...walk("./prisma")];
const regex = /[\uFFFD\u01EC\u00DD\u00DE\u00D0]/g; 

allFiles.forEach(file => {
  const content = fs.readFileSync(file, "utf8");
  if (content.match(regex) || content.includes("Ã") || content.includes("")) {
    console.log("Found in:", file);
    const lines = content.split("\n");
    lines.forEach((line, i) => {
      if (line.match(regex) || line.includes("Ã") || line.includes("")) {
        console.log(`  Line ${i + 1}: ${line.trim()}`);
      }
    });
  }
});
