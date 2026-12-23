import add from "./git/add.mjs";
import commit from "./git/commit.mjs";
import push from "./git/push.mjs";
export default add;
Object.assign(add, { add, commit, push });
