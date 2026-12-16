import { readdir, unlink } from "node:fs/promises";
import { resolve } from "node:path";

const generatedConfigPattern = /^[a-f0-9]{12}\.next\.config\.ts$/i;

for (const name of await readdir(process.cwd())) {
  if (!generatedConfigPattern.test(name)) {
    continue;
  }

  await unlink(resolve(process.cwd(), name));
  console.warn(`Removed stale Next.js config artifact: ${name}`);
}
