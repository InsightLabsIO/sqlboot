import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT_DIR = path.resolve(__dirname, "..", "..");
const SQLBOOT_PATH = path.join(ROOT_DIR, "sqlboot");
const PS1_PATH = path.join(ROOT_DIR, "sqlboot-windows.ps1");

describe("installer script integrity", () => {
  it("uses latest multi-arch Oracle Free image and modern Docker installers without deprecated cask", () => {
    const script = fs.readFileSync(SQLBOOT_PATH, "utf8");

    expect(script).toContain("gvenzl/oracle-free:slim-faststart");
    expect(script).toContain("brew install --cask docker-desktop");
    expect(script).not.toContain("brew install --cask docker\n");
    expect(script).toContain("install_docker_ce_linux");
    expect(script).toContain("FREEPDB1");
    expect(script).not.toContain('next_step="Run `sqlboot init`."');
    expect(script).not.toMatch(/(?<!\+)"\$\{DOCKER_PLATFORM_ARGS\[@\]\}"/);
  });

  it("passes bash syntax check and help execution", () => {
    execFileSync("bash", ["-n", SQLBOOT_PATH]);
    const helpOutput = execFileSync("bash", [SQLBOOT_PATH, "help"], {
      encoding: "utf8",
    });
    expect(helpOutput).toContain("sqlboot init");
    expect(helpOutput).toContain("SQLBOOT_ORACLE_SHM_SIZE");
  });

  it("validates embedded shell scripts inside sqlboot-windows.ps1 with sh -n", () => {
    const ps1 = fs.readFileSync(PS1_PATH, "utf8");
    const matches = [...ps1.matchAll(/=\s*@'\r?\n([\s\S]*?)\r?\n'@/g)];

    expect(matches.length).toBeGreaterThanOrEqual(3);
    for (const match of matches) {
      const result = spawnSync("sh", ["-n"], {
        input: match[1],
        encoding: "utf8",
      });
      expect(result.status).toBe(0);
    }
  });
});
