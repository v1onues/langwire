import { defineConfig } from "tsup";

const includeExampleEntry = process.env.LANGWIRE_INCLUDE_EXAMPLE_ENTRY === "true";

export default defineConfig({
  entry: includeExampleEntry ? ["src/index.ts", "examples/basic-chat.ts"] : ["src/index.ts"],
  outDir: "dist",
  format: ["cjs", "esm"],
  dts: {
    compilerOptions: {
      ignoreDeprecations: "6.0"
    }
  },
  clean: true,
  sourcemap: true,
  target: "es2020"
});
