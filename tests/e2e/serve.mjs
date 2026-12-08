// Local rehearsal without any cloud accounts:  node tests/e2e/serve.mjs
// Uses the stand-in evaluator, so scores here are NOT real AI judgements. Ctrl+C to stop.
import { ADMIN, APP, startStack } from "./stack.mjs";

const stack = await startStack({ build: !process.argv.includes("--no-build") });
console.log(`\nStudent portal: ${APP}\nControl room:   ${APP}/admin  (${ADMIN.email} / ${ADMIN.password})\n`);
process.on("SIGINT", () => {
  stack.stop();
  process.exit(0);
});
