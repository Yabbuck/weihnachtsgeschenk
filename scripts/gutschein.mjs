import { join } from "node:path";
import { parseArgs } from "node:util";
import { createGift, project } from "./create-gift.mjs";

try {
  const { values } = parseArgs({
    options: { name: { type: "string" }, code: { type: "string" }, url: { type: "string" } },
  });
  if (!values.name || !values.code || !values.url) {
    throw new Error('Aufruf: npm run gutschein -- --name "Vorname" --code "GUTSCHEINCODE" --url "https://konto.github.io/repo/"');
  }
  const { handout } = await createGift({
    name: values.name,
    code: values.code,
    base: values.url,
    site: join(project, "docs"),
    privateDir: join(project, "privat", "zugänge"),
  });
  console.log(`Link und Druck-QR liegen hier: ${handout}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
