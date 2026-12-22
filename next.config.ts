import type { NextConfig } from "next";

// A fully static site: no server code, so nothing a student types can reach us.
const config: NextConfig = { output: "export" };
export default config;
