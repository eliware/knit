export default function writeHelp(write) {
  write("Usage: knit-cli <runs|run ID|logs ID [--follow]|--help|--version>");
  write("List recent runs, inspect one run, or read its logs.");
  write("--help             Print this help.");
  write("--version          Print the package version.");
  write("runs               List recent deployment runs.");
  write("run ID             Show one deployment run and its steps.");
  write("logs ID [--follow] Read run logs and optionally follow new steps.");
}
