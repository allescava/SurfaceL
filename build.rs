//! Builds the React frontend during `cargo build`:
//!   1. type-checks web/src with tsc
//!   2. bundles web/src/main.tsx with esbuild into $OUT_DIR/app.js (embedded by src/main.rs)
//!
//! Needs `pnpm install` once (node_modules). Set SKIP_TSC=1 to skip the type check.

use std::{env, path::Path, process::Command};

fn bin(name: &str) -> String {
    let p = if cfg!(windows) { format!("node_modules/.bin/{name}.cmd") } else { format!("node_modules/.bin/{name}") };
    if !Path::new(&p).exists() {
        panic!("\n\n`{name}` not found. Run `pnpm install` once in the project folder, then build again.\n\n");
    }
    p
}

fn run(cmd: &mut Command, what: &str) {
    let status = cmd.status().unwrap_or_else(|e| panic!("failed to run {what}: {e}"));
    if !status.success() {
        panic!("{what} failed (see errors above).");
    }
}

fn main() {
    println!("cargo:rerun-if-changed=web/src");
    println!("cargo:rerun-if-changed=tsconfig.json");
    println!("cargo:rerun-if-changed=package.json");
    println!("cargo:rerun-if-env-changed=SKIP_TSC");

    let out = format!("{}/app.js", env::var("OUT_DIR").expect("OUT_DIR"));

    if env::var("SKIP_TSC").is_err() {
        run(Command::new(bin("tsc")).args(["-p", "tsconfig.json"]), "TypeScript type check");
    }

    run(
        Command::new(bin("esbuild")).args([
            "web/src/main.tsx",
            "--bundle",
            "--minify",
            "--format=iife",
            "--target=es2020",
            "--define:process.env.NODE_ENV=\"production\"",
            "--log-level=warning",
            &format!("--outfile={out}"),
        ]),
        "esbuild bundle",
    );
}
