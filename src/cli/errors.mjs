export default function reportCliError(error, writeError) {
  writeError(error?.message || "Knit could not contact or authenticate with the API.");
  return 1;
}
