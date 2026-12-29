import { log } from "@eliware/common";
import main from "./main.mjs";

function start(runtime) {
  return main(runtime).catch((error) => {
    log.error("@eliware/knit could not start", { code: error?.code, message: error?.message });
    process.exit(1);
  });
}

export default start;
Object.assign(start, { start });
