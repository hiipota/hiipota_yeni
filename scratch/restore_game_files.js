const fs = require('fs');

const transcriptPath = "C:\\Users\\SAO\\.gemini\\antigravity\\brain\\74444aeb-4780-40e3-a8e5-cec89251a688\\.system_generated\\logs\\transcript.jsonl";
const lines = fs.readFileSync(transcriptPath, 'utf8').split('\n');

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (!line.trim()) continue;
  try {
    const obj = JSON.parse(line);
    if (obj.tool_calls) {
      for (const tc of obj.tool_calls) {
        if (tc.name === 'run_command') {
          const cmd = tc.args.CommandLine || "";
          if (i === 218) { // Line 218 was game-limits
            console.log("=== LINE 218 COMMAND DETAILS ===");
            console.log("Total length:", cmd.length);
            console.log("Index of @':", cmd.indexOf("@'"));
            console.log("Index of '@:", cmd.lastIndexOf("'@"));
            console.log("End slice of 300 chars:");
            console.log(cmd.substring(cmd.length - 300));
          }
          if (i === 227) { // Line 227 was admin-settings
            console.log("=== LINE 227 COMMAND DETAILS ===");
            console.log("Total length:", cmd.length);
            console.log("Index of @':", cmd.indexOf("@'"));
            console.log("Index of '@:", cmd.lastIndexOf("'@"));
            console.log("End slice of 300 chars:");
            console.log(cmd.substring(cmd.length - 300));
          }
        }
      }
    }
  } catch (e) {}
}
