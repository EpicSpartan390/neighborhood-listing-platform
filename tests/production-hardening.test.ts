import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf8");

describe("production hardening configuration", () => {
  it("builds a standalone image and drops root privileges", () => {
    const dockerfile = read("Dockerfile");
    expect(dockerfile).toContain("AS builder");
    expect(dockerfile).toContain("AS production");
    expect(dockerfile).toContain("USER nextjs");
    expect(dockerfile).toContain('CMD ["node", "server.js"]');
  });

  it("runs the container with a read-only filesystem and no capabilities", () => {
    const compose = read("docker-compose.prod.yml");
    expect(compose).toContain("read_only: true");
    expect(compose).toContain("no-new-privileges:true");
    expect(compose).toContain("cap_drop:");
    expect(compose).toContain("- ALL");
  });

  it("excludes local credentials and development material from the image", () => {
    const ignore = read(".dockerignore");
    expect(ignore).toContain(".env*");
    expect(ignore).toContain("node_modules");
    expect(ignore).toContain("tests");
  });
});
