import { execFile as realExecFile } from "child_process";

function push({ execFile = realExecFile } = {}) {
  return new Promise((resolve, reject) => {
    execFile("git", ["push", "--quiet"], (error, stdout, stderr) => {
      if (error) {
        reject(new Error(`git push error: ${stderr}`));
      } else {
        resolve(stdout);
      }
    });
  });
}
export default push;
