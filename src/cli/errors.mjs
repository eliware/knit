export default function reportCliError(error, writeError) {
  writeError(error?.message || "@eliware/knit could not contact or authenticate with the API.");
  return 1;
}
