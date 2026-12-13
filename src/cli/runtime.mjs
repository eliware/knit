import { registerHandlers, registerSignals } from "@eliware/common";

export default function setupRuntime({ processObj = process, log } = {}) {
  const errorHandlers = registerHandlers({ processObj, log });
  const signalHandlers = registerSignals({
    processObj,
    log,
    shutdownHook: () => errorHandlers.removeHandlers(),
  });
  return {
    removeHandlers() {
      signalHandlers.removeHandlers();
      errorHandlers.removeHandlers();
    },
  };
}
