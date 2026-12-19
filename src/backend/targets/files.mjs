import fs from "node:fs";
function validateTargetFiles(config, fsModule) {
  const files = Object.values(config.targets).flatMap((target) => [
    target.identity,
    target.knownHosts,
    target.hostCa,
  ]);
  return files.every((file) => {
    try {
      fsModule.accessSync(file, fs.constants.R_OK);
      return fsModule.statSync(file).isFile();
    } catch {
      return false;
    }
  });
}
export default validateTargetFiles;
