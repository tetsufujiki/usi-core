// Usage: node scripts/sync-contact-guard.mjs <usi-studio> <usi-yosakoi> [--write]
import { readFileSync, copyFileSync, lstatSync, realpathSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"

const args = process.argv.slice(2)
const write = args.at(-1) === "--write"
if (write) args.pop()
if (args.length !== 2) throw new Error("Expected Studio and Yosakoi checkout paths")
const source = fileURLToPath(new URL("../", import.meta.url))
const pending = []
for (const [index, root] of args.entries()) {
  const cwd = realpathSync(root)
  const git = (...flags) => execFileSync("git", flags, { cwd, encoding: "utf8" }).trim()
  const repo = ["usi-studio", "usi-yosakoi"][index]
  const remote = git("remote", "get-url", "origin").replace(/\.git$/, "")
  if (!remote.endsWith("/tetsufujiki/" + repo) && !remote.endsWith(":tetsufujiki/" + repo)) {
    throw new Error("Unexpected remote for " + repo)
  }
  for (const file of ["lib/contact-guard.ts", "tests/contact-guard.test.mjs"]) {
    const from = resolve(source, file)
    const to = resolve(cwd, file)
    if (!lstatSync(to).isFile() || realpathSync(to) !== to) throw new Error("Unexpected path: " + file)
    if (readFileSync(from).equals(readFileSync(to))) continue
    console.log(repo, file, "differs")
    if (write && (!git("branch", "--show-current").startsWith("codex/") ||
        git("status", "--porcelain", "--", file))) {
      throw new Error("Use a clean destination file on a codex/ branch")
    }
    pending.push({from, to})
  }
}
if (write) {
  for (const {from, to} of pending) copyFileSync(from, to)
} else if (pending.length) {
  process.exitCode = 1
} else {
  console.log("Contact policy and shared tests match in all three repositories.")
}
