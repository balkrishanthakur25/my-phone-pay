import { readdir } from "node:fs/promises";

const testFiles = (await readdir(new URL(".", import.meta.url)))
  .filter((file) => file.endsWith(".test.mjs"))
  .sort();

await Promise.all(testFiles.map((file) => import(new URL(file, import.meta.url))));
