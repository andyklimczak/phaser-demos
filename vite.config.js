import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const rootDir = process.cwd();
const demosDir = path.resolve(rootDir, "demos");

function getDemoInputs() {
  if (!fs.existsSync(demosDir)) {
    return {};
  }

  const entries = {};
  for (const entry of fs.readdirSync(demosDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }

    const htmlPath = path.join(demosDir, entry.name, "index.html");
    if (fs.existsSync(htmlPath)) {
      entries[`demo-${entry.name}`] = htmlPath;
    }
  }

  return entries;
}

function copyIfExists(sourcePath, targetPath) {
  if (!fs.existsSync(sourcePath)) {
    return;
  }

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.copyFileSync(sourcePath, targetPath);
}

function copyDirIfExists(sourceDir, targetDir) {
  if (!fs.existsSync(sourceDir)) {
    return;
  }

  fs.mkdirSync(targetDir, { recursive: true });
  fs.cpSync(sourceDir, targetDir, { recursive: true });
}

export default defineConfig({
  appType: "mpa",
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(rootDir, "index.html"),
        ...getDemoInputs()
      }
    }
  },
  plugins: [
    {
      name: "copy-static-assets",
      closeBundle() {
        const distDir = path.resolve(rootDir, "dist");
        const registryFile = path.resolve(demosDir, "registry.json");
        const assetsDir = path.resolve(rootDir, "assets");

        if (!fs.existsSync(distDir)) {
          return;
        }

        copyIfExists(registryFile, path.join(distDir, "demos", "registry.json"));
        copyDirIfExists(assetsDir, path.join(distDir, "assets"));
      }
    }
  ]
});
