import { execFile as realExecFile } from "child_process";
import { log as logger } from "@eliware/common";

function commit({ message, log = logger, execFile = realExecFile }) {
  return new Promise((resolve, reject) => {
    execFile("git", ["commit", "--quiet", "-m", message], (error, stdout, stderr) => {
      if (error) {
        log.error(`git commit error: ${stderr}`);
        reject(new Error(`git commit error: ${stderr}`));
      } else {
        log.info("git commit success");
        resolve(stdout);
      }
    });
  });
}
export default commit;
