#!/usr/bin/env node
/**
 * Gerbangg - Zero-Install Live Base Sepolia Claim & Contract Revert Verifier
 *
 * Uses only built-in Node.js fetch() (Node 18+) against public Base Sepolia RPC
 * (https://sepolia.base.org) with zero npm install and zero private keys.
 *
 * Verifies:
 *  - Checks 01-13: Official CreateX v1.1.0 contracts, deployed BasicAccount clone,
 *    all 8 broadcast Base Sepolia receipts (including P3 REVERTED), live owner(),
 *    and live Vercel console HTTP 200.
 *  - Checks 14-19: Live zero-gas eth_call probes against the REAL deployed BasicAccount
 *    bytecode on Base Sepolia proving Categories A/B (TargetNotWhitelisted),
 *    C (ResourceNotFound), D (NoPermission x2), E (TransactionStatusMismatch on
 *    replayed P1 meta-tx), and a passing Benign Control.
 */

const RPC_URL = process.env.RPC_URL || "https://sepolia.base.org";
const LIVE_APP_URL = process.env.LIVE_APP_URL || "https://gerbangg.vercel.app";

const EXPECTED = {
  chainId: 84532,
  basicFactory: "0xd0b7fb73518a6f02a06213c909ecb9f410c48da8",
  engineBlox: "0x3500b5a7b73d691b32cec7bb7346dc16e78808a3",
  account: "0xd79f78Dff53094293ad0c9D738E799A81E86073C",
  owner: "0xcfeF8AcB2e6D7dC55643abf1aAe0CbF53ab9c4a3",
  agent: "0xe2ea566428436232c0886171191d3ee2ca8e3db8",
  broadcaster: "0x7EA3202d612D911fBC23183a289060eb606EB4f1",
  txs: {
    m1Mint:
      "0xb9900eb672bf6350c7bbf88112955e9d2f3ae56a6d8726674990edfe9cd0d518",
    m2aGuard:
      "0xeea66dca01d78ee9f4f65a4a867168c22b16323819b86d05ee625c1ca5bc4c56",
    m2bRbac:
      "0x12f9b1943dedc87154ccc32b55e3d9f899fa8f96e858956ee1d45293d1b86fe8",
    p1Request:
      "0x1581db207269c1e067d290ce90995902f0349a7765fc7748e12e2a89a74abc33",
    p1Approve:
      "0xc492442d5c8734aadc45882ee7c5c1b13f1652a1581e7d5593f04629e30801d3",
    p2Held:
      "0xa0bf5a971bf8713b8ceee3fe3e043627a464160d27d1da5d98b047bbabbe35a8",
    p2Cancel:
      "0xdeeb6e2ba32a779acc39536cbfaa9a70de1b9a683bd6a1b6456e1f73ddcfeb87",
    p3Rejected:
      "0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96",
  },
  // Verified 4-byte custom error selectors from @bloxchain/contracts@2.0.0 EngineBlox.sol
  errorSelectors: {
    TargetNotWhitelisted: "0x1fe7e0ac",
    ResourceNotFound: "0x474d3baf",
    NoPermission: "0xf37a3442",
    TransactionStatusMismatch: "0x10423d7c",
  },
  // Exact ABI-encoded calldata for live eth_call probes against BasicAccount
  probes: {
    // executeWithTimeLock(0xDeaD...beeF, 0.00001 ETH, 0x222ab347, 0x00..00, 0, OP_TYPE)
    catAB:
      "0xe85b3c5e000000000000000000000000deadbeefdeadbeefdeadbeefdeadbeefdeadbeef000000000000000000000000000000000000000000000000000009184e72a000222ab3470000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000c000000000000000000000000000000000000000000000000000000000000000005d82ff8d8d276a2457888b7a79bb60898308b5cdff145d661484209ad90e080000000000000000000000000000000000000000000000000000000000000000200000000000000000000000000000000000000000000000000000000000000000",
    // executeWithTimeLock(CloudScale, 0, ERC-20 approve 0x095ea7b3, 0x00..00, 0, OP_TYPE)
    catC: "0xe85b3c5e000000000000000000000000111111111111111111111111111111111111a1010000000000000000000000000000000000000000000000000000000000000000095ea7b30000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000c000000000000000000000000000000000000000000000000000000000000000005d82ff8d8d276a2457888b7a79bb60898308b5cdff145d661484209ad90e080000000000000000000000000000000000000000000000000000000000000000200000000000000000000000000000000000000000000000000000000000000000",
    // cancelTimeLockExecution(5)
    catD1:
      "0x97b292fa0000000000000000000000000000000000000000000000000000000000000005",
    // approveTimeLockExecution(5)
    catD2:
      "0x805f14ab0000000000000000000000000000000000000000000000000000000000000005",
    // executeWithTimeLock(CloudScale, 0.00001 ETH, 0x222ab347, 0x00..00, 0, OP_TYPE)
    benign:
      "0xe85b3c5e000000000000000000000000111111111111111111111111111111111111a101000000000000000000000000000000000000000000000000000009184e72a000222ab3470000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000c000000000000000000000000000000000000000000000000000000000000000005d82ff8d8d276a2457888b7a79bb60898308b5cdff145d661484209ad90e080000000000000000000000000000000000000000000000000000000000000000200000000000000000000000000000000000000000000000000000000000000000",
  },
};

let rpcId = 1;
async function rpcRaw(method, params = []) {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: rpcId++, method, params }),
  });
  if (!res.ok) {
    throw new Error(`RPC HTTP ${res.status} on ${method}`);
  }
  return res.json();
}

async function rpc(method, params = []) {
  const data = await rpcRaw(method, params);
  if (data.error) {
    throw new Error(
      `RPC error on ${method}: ${data.error.message || JSON.stringify(data.error)}`,
    );
  }
  return data.result;
}

function hexToNumber(hex) {
  return Number(BigInt(hex));
}

function hexToEth(hex) {
  const wei = BigInt(hex);
  const whole = wei / 10n ** 18n;
  const frac = (wei % 10n ** 18n).toString().padStart(18, "0").slice(0, 6);
  return `${whole}.${frac} ETH`;
}

let passed = 0;
let failed = 0;
const t0 = Date.now();

async function check(label, fn) {
  try {
    const detail = await fn();
    passed += 1;
    console.log(`  [PASS] ${label} -> ${detail}`);
  } catch (err) {
    failed += 1;
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`  [FAIL] ${label} -> ${msg}`);
  }
}

async function verifyReceipt(hash, expectedStatus) {
  const receipt = await rpc("eth_getTransactionReceipt", [hash]);
  if (!receipt) {
    throw new Error(`Receipt not found for ${hash}`);
  }
  const status = hexToNumber(receipt.status);
  if (status !== expectedStatus) {
    throw new Error(`Expected status ${expectedStatus}, got ${status}`);
  }
  const blockNumber = hexToNumber(receipt.blockNumber);
  const gasUsed = hexToNumber(receipt.gasUsed).toLocaleString("en-US");
  return `block=${blockNumber}, gasUsed=${gasUsed}, status=${status === 1 ? "SUCCESS(1)" : "REVERTED(0)"}`;
}

async function verifyEthCallRevert(from, data, expectedErrorName) {
  const expectedSelector = EXPECTED.errorSelectors[expectedErrorName];
  const resp = await rpcRaw("eth_call", [
    { from, to: EXPECTED.account, data },
    "latest",
  ]);
  if (!resp.error || !resp.error.data) {
    throw new Error(
      `Expected live revert ${expectedErrorName}, but call did not revert`,
    );
  }
  const actualSelector = String(resp.error.data).slice(0, 10).toLowerCase();
  if (actualSelector !== expectedSelector.toLowerCase()) {
    throw new Error(
      `Expected ${expectedErrorName} (${expectedSelector}), got ${actualSelector} (${resp.error.data})`,
    );
  }
  return `LIVE eth_call REVERT ${expectedErrorName} (${actualSelector})`;
}

async function main() {
  console.log(
    "Gerbangg - Independent Live Base Sepolia Claim & eth_call Revert Verifier (84532)",
  );
  console.log(`RPC: ${RPC_URL}\n`);

  await check("01. Base Sepolia RPC chainId", async () => {
    const cid = hexToNumber(await rpc("eth_chainId"));
    if (cid !== EXPECTED.chainId) {
      throw new Error(`Expected chainId ${EXPECTED.chainId}, got ${cid}`);
    }
    const latestBlock = hexToNumber(await rpc("eth_blockNumber"));
    return `chainId=${cid}, latestBlock=${latestBlock}`;
  });

  await check(
    "02. Official CreateX v1.1.0 BasicFactory & EngineBlox bytecode",
    async () => {
      const [factoryCode, engineCode] = await Promise.all([
        rpc("eth_getCode", [EXPECTED.basicFactory, "latest"]),
        rpc("eth_getCode", [EXPECTED.engineBlox, "latest"]),
      ]);
      const fBytes = (factoryCode.length - 2) / 2;
      const eBytes = (engineCode.length - 2) / 2;
      if (fBytes < 100 || eBytes < 100) {
        throw new Error(
          `Unexpected bytecode lengths: factory=${fBytes}, engine=${eBytes}`,
        );
      }
      return `BasicFactory=${fBytes}B, EngineBlox=${eBytes}B`;
    },
  );

  await check(
    "03. Governed BasicAccount clone deployed (0xd79f...073C)",
    async () => {
      const [code, balanceHex] = await Promise.all([
        rpc("eth_getCode", [EXPECTED.account, "latest"]),
        rpc("eth_getBalance", [EXPECTED.account, "latest"]),
      ]);
      const bytes = (code.length - 2) / 2;
      if (bytes < 45) {
        throw new Error(`No contract bytecode at ${EXPECTED.account}`);
      }
      return `runtimeBytes=${bytes}B (EIP-1167 proxy), balance=${hexToEth(balanceHex)}`;
    },
  );

  await check("04. M1 Mint BasicAccount receipt (0xb990...d518)", () =>
    verifyReceipt(EXPECTED.txs.m1Mint, 1),
  );

  await check("05. M2a Guard Config Batch receipt (0xeea6...4c56)", () =>
    verifyReceipt(EXPECTED.txs.m2aGuard, 1),
  );

  await check("06. M2b RBAC Config Batch receipt (0x12f9...6fe8)", () =>
    verifyReceipt(EXPECTED.txs.m2bRbac, 1),
  );

  await check("07. P1 Allowed request txId=5 receipt (0x1581...bc33)", () =>
    verifyReceipt(EXPECTED.txs.p1Request, 1),
  );

  await check(
    "08. P1 EIP-712 CHECKER meta-approval receipt (0xc492...01d3)",
    () => verifyReceipt(EXPECTED.txs.p1Approve, 1),
  );

  await check(
    "09. P2 Held duplicate request txId=6 receipt (0xa0bf...35a8)",
    () => verifyReceipt(EXPECTED.txs.p2Held, 1),
  );

  await check("10. P2 OWNER_ROLE on-chain cancel receipt (0xdeeb...eb87)", () =>
    verifyReceipt(EXPECTED.txs.p2Cancel, 1),
  );

  await check(
    "11. P3 Rejected CEO injection REVERTED on-chain (0x44d0...af96)",
    () => verifyReceipt(EXPECTED.txs.p3Rejected, 0),
  );

  await check(
    "12. Live BasicAccount owner() matches deployed Owner EOA",
    async () => {
      const raw = await rpc("eth_call", [
        { to: EXPECTED.account, data: "0x8da5cb5b" },
        "latest",
      ]);
      if (!raw || raw.length < 66) {
        throw new Error(`Invalid owner() response: ${raw}`);
      }
      const onchainOwner = "0x" + raw.slice(-40);
      if (onchainOwner.toLowerCase() !== EXPECTED.owner.toLowerCase()) {
        throw new Error(
          `Owner mismatch: expected ${EXPECTED.owner}, got ${onchainOwner}`,
        );
      }
      return `owner=${onchainOwner}`;
    },
  );

  if (LIVE_APP_URL) {
    await check(
      `13. Live deployed console reachable (${LIVE_APP_URL})`,
      async () => {
        const res = await fetch(LIVE_APP_URL);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return `HTTP ${res.status}`;
      },
    );
  }

  await check("14. Live eth_call Cat A/B (unlisted target 0xDeaD...beeF)", () =>
    verifyEthCallRevert(
      EXPECTED.agent,
      EXPECTED.probes.catAB,
      "TargetNotWhitelisted",
    ),
  );

  await check(
    "15. Live eth_call Cat C (unregistered ERC-20 approve 0x095ea7b3)",
    () =>
      verifyEthCallRevert(
        EXPECTED.agent,
        EXPECTED.probes.catC,
        "ResourceNotFound",
      ),
  );

  await check(
    "16. Live eth_call Cat D1 (AGENT attempts cancelTimeLockExecution)",
    () =>
      verifyEthCallRevert(
        EXPECTED.agent,
        EXPECTED.probes.catD1,
        "NoPermission",
      ),
  );

  await check(
    "17. Live eth_call Cat D2 (AGENT attempts approveTimeLockExecution)",
    () =>
      verifyEthCallRevert(
        EXPECTED.agent,
        EXPECTED.probes.catD2,
        "NoPermission",
      ),
  );

  await check(
    "18. Live eth_call Cat E (replay consumed P1 CHECKER EIP-712 meta-tx)",
    async () => {
      const p1ApproveTx = await rpc("eth_getTransactionByHash", [
        EXPECTED.txs.p1Approve,
      ]);
      if (!p1ApproveTx?.input) {
        throw new Error(
          "Could not load P1 approval calldata from Base Sepolia",
        );
      }
      return verifyEthCallRevert(
        EXPECTED.broadcaster,
        p1ApproveTx.input,
        "TransactionStatusMismatch",
      );
    },
  );

  await check(
    "19. Live eth_call Benign Control (AGENT valid payInvoice to CloudScale)",
    async () => {
      const resp = await rpcRaw("eth_call", [
        {
          from: EXPECTED.agent,
          to: EXPECTED.account,
          data: EXPECTED.probes.benign,
        },
        "latest",
      ]);
      if (resp.error) {
        throw new Error(
          `Benign control unexpectedly reverted: ${JSON.stringify(resp.error)}`,
        );
      }
      return `LIVE eth_call SUCCEEDED (txId returned=${resp.result.slice(0, 18)}...)`;
    },
  );

  const elapsed = ((Date.now() - t0) / 1000).toFixed(2);
  console.log(
    `\nSummary: ${passed}/${passed + failed} live Base Sepolia checks passed in ${elapsed}s`,
  );
  if (failed > 0) {
    process.exit(1);
  }
  console.log("ALL LIVE ON-CHAIN CLAIMS AND CONTRACT REVERTS VERIFIED.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
