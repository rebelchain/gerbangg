#!/usr/bin/env node
/**
 * Minimal 1-command reproducer for the two @bloxchain/sdk@2.0.2 bugs documented in FEEDBACK.md:
 *   Bug 1: ROLES.* constants are double-hex-encoded as 66 bytes (134 hex chars) instead of bytes32 (66 hex chars).
 *   Bug 2: GAS_ENVELOPE.guardConfigBatch (1,000,000) is undersized for a 4-action guard batch on Base Sepolia.
 */

const RPC_URL = process.env.RPC_URL || "https://sepolia.base.org";
const OOG_TX =
  "0xa89134e20baac78491865631eb4690b4e1c08d3c4231d587691e52d79b079eef";
const OK_TX =
  "0xeea66dca01d78ee9f4f65a4a867168c22b16323819b86d05ee625c1ca5bc4c56";

async function rpc(method, params) {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  return (await res.json()).result;
}

async function main() {
  const sdk = await import("@bloxchain/sdk");

  console.log(
    "=== Bug 1: @bloxchain/sdk@2.0.2 ROLES.* double-hex encoding (bytes66 vs bytes32) ===",
  );
  for (const key of ["OWNER_ROLE", "BROADCASTER_ROLE", "RECOVERY_ROLE"]) {
    const val = sdk.ROLES?.[key];
    const byteLen =
      typeof val === "string" && val.startsWith("0x")
        ? (val.length - 2) / 2
        : -1;
    const decodedAscii =
      typeof val === "string" && val.startsWith("0x3078")
        ? Buffer.from(val.slice(2), "hex").toString("utf8")
        : "n/a";
    console.log(`  ROLES.${key}: ${byteLen} bytes (expected 32 bytes)`);
    console.log(`    raw:          ${val}`);
    console.log(`    ascii-decode: ${decodedAscii}`);
  }

  console.log(
    "\n=== Bug 2: GAS_ENVELOPE.guardConfigBatch (1,000,000) vs Base Sepolia 4-action batch ===",
  );
  console.log(
    `  SDK GAS_ENVELOPE.guardConfigBatch = ${sdk.GAS_ENVELOPE?.guardConfigBatch?.toString()}`,
  );

  const [oogReceipt, okReceipt] = await Promise.all([
    rpc("eth_getTransactionReceipt", [OOG_TX]),
    rpc("eth_getTransactionReceipt", [OK_TX]),
  ]);

  if (oogReceipt) {
    console.log(
      `  OOG tx ${OOG_TX.slice(0, 14)}...: status=${Number(BigInt(oogReceipt.status))}, block=${Number(BigInt(oogReceipt.blockNumber))}, gasUsed=${Number(BigInt(oogReceipt.gasUsed)).toLocaleString("en-US")}`,
    );
  }
  if (okReceipt) {
    console.log(
      `  OK  tx ${OK_TX.slice(0, 14)}...: status=${Number(BigInt(okReceipt.status))}, block=${Number(BigInt(okReceipt.blockNumber))}, gasUsed=${Number(BigInt(okReceipt.gasUsed)).toLocaleString("en-US")}`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
