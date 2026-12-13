export default function parseArguments(args) {
  if (args.length === 0 || (args.length === 1 && args[0] === "--help")) return { type: "help" };
  if (args.length === 1 && args[0] === "--version") return { type: "version" };
  if (args.length === 1 && args[0] === "runs") return { type: "runs" };
  if (args.length === 2 && args[0] === "run" && args[1]) return { type: "run", id: args[1] };
  if (args.length === 2 && args[0] === "logs" && args[1])
    return { type: "logs", id: args[1], follow: false };
  if (args.length === 3 && args[0] === "logs" && args[1] && args[2] === "--follow")
    return { type: "logs", id: args[1], follow: true };
  return { type: "unknown", argument: args.join(" ") };
}
