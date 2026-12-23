import { execFile as realExecFile } from "child_process";
import { log as logger } from "@eliware/common";

/**
 * Stages a file for commit using git add.
 * @param {Object} params
 * @param {string} params.filePath - The file path to add.
 * @param {Object} [params.log] - Logger instance to use.
 * @returns {Promise<string>} The stdout from git add.
 */
function add({ filePath, log = logger, execFile = realExecFile }) {
  return new Promise((resolve, reject) => {
    execFile("git", ["add", "--", filePath], (error, stdout, stderr) => {
      if (error) {
        log.error(`git add error: ${stderr}`);
        reject(new Error(`git add error: ${stderr}`));
      } else {
        log.info(`git add success: ${filePath}`);
        resolve(stdout);
      }
    });
  });
}
export default add;
