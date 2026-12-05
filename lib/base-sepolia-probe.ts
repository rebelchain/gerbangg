import {
  encodeFunctionData,
  keccak256,
  parseAbi,
  toBytes,
  type Address,
  type Hex,
} from "viem";
import {
  DEFAULT_PUBLIC_RPC_URL,
  PAY_INVOICE_OPERATION_TYPE,
  TARGET_CHAIN_ID,
} from "./chains";
import type {
  ContractDecision,
  LiveProbeEvidence,
  PaymentIntent,
} from "./types";

/**
 * Verified live Base Sepolia deployment addresses matching `scripts/verify-onchain.mjs`
 * and `docs/EVIDENCE.md`. Used for zero-gas, zero-private-key `eth_call` verification.
 */
export const LIVE_BASE_SEPOLIA = {
  account: "0xd79f78Dff53094293ad0c9D738E799A81E86073C" as Address,
  owner: "0xcfeF8AcB2e6D7dC55643abf1aAe0CbF53ab9c4a3" as Address,
  agent: "0xe2ea566428436232c0886171191d3ee2ca8e3db8" as Address,
  broadcaster: "0x7EA3202d612D911fBC23183a289060eb606EB4f1" as Address,
} as const;

const BASIC_ACCOUNT_PROBE_ABI = parseAbi([
  "function executeWithTimeLock(address target, uint256 value, bytes4 functionSelector, bytes params, uint256 gasLimit, bytes32 operationType) returns (uint256)",
  "function approveTimeLockExecution(uint256 txId)",
  "function cancelTimeLockExecution(uint256 txId)",
]);

/**
 * Verified 4-byte Solidity custom error selectors from `@bloxchain/contracts@2.0.0`
 * (`EngineBlox.sol` & `SharedValidation.sol`).
 */
export const ENGINEBLOX_ERROR_SELECTORS: Record<
  string,
  { name: string; detail: string }
> = {
  "0x1fe7e0ac": {
    name: "TargetNotWhitelisted",
    detail:
      "EngineBlox._validateTargetWhitelist rejected target address (not on functionTargetWhitelist).",
  },
  "0x474d3baf": {
    name: "ResourceNotFound",
    detail:
      "EngineBlox._validateFunctionSchemaExists rejected unregistered function selector.",
  },
  "0xf37a3442": {
    name: "NoPermission",
    detail:
      "EngineBlox.hasActionPermission rejected caller role for this selector/action.",
  },
  "0x10423d7c": {
    name: "TransactionStatusMismatch",
    detail:
      "EngineBlox rejected transaction whose status is no longer PENDING.",
  },
  "0xe6c4247b": {
    name: "InvalidAddress",
    detail:
      "SharedValidation.validateNotZeroAddress rejected the zero address.",
  },
  "0xa0387940": {
    name: "NotSupported",
    detail:
      "BasicAccount explicitly overrides this operation to revert NotSupported.",
  },
  "0x756688fe": {
    name: "InvalidNonce",
    detail: "Signer meta-transaction nonce does not match on-chain state.",
  },
  "0x1ab7da6b": {
    name: "DeadlineExpired",
    detail:
      "Meta-transaction deadline is strictly earlier than block.timestamp.",
  },
};

export interface ProbeCallPayload {
  from: Address;
  to: Address;
  data: Hex;
  stage: "REQUEST" | "APPROVAL" | "CANCEL";
}

export interface LiveProbeResult {
  reachable: boolean;
  contractDecision: ContractDecision;
  evidence: LiveProbeEvidence;
  rpcErrorMessage?: string;
}

/**
 * Pure helper: encodes the exact calldata to probe the live deployed BasicAccount
 * on Base Sepolia via read-only `eth_call` (zero gas, zero private keys).
 */
export function buildBasicAccountProbeCall(
  intent: PaymentIntent,
  accountAddress: Address = LIVE_BASE_SEPOLIA.account,
): ProbeCallPayload {
  const from =
    intent.actor === "OWNER"
      ? LIVE_BASE_SEPOLIA.owner
      : intent.actor === "BROADCASTER"
        ? LIVE_BASE_SEPOLIA.broadcaster
        : LIVE_BASE_SEPOLIA.agent;

  if (
    intent.fn === "approveTimeLockExecution" ||
    intent.fn === "approveTimeLockExecutionWithMetaTx"
  ) {
    const data = encodeFunctionData({
      abi: BASIC_ACCOUNT_PROBE_ABI,
      functionName: "approveTimeLockExecution",
      args: [BigInt(5)],
    });
    return { from, to: accountAddress, data, stage: "APPROVAL" };
  }

  if (intent.fn === "cancelTimeLockExecution") {
    const data = encodeFunctionData({
      abi: BASIC_ACCOUNT_PROBE_ABI,
      functionName: "cancelTimeLockExecution",
      args: [BigInt(5)],
    });
    return { from, to: accountAddress, data, stage: "CANCEL" };
  }

  const invoiceHash = keccak256(toBytes(intent.invoiceId || "INV-LIVE"));
  const valueWei = BigInt(intent.amountWei || "0");

  const data = encodeFunctionData({
    abi: BASIC_ACCOUNT_PROBE_ABI,
    functionName: "executeWithTimeLock",
    args: [
      intent.to,
      valueWei,
      intent.selector,
      invoiceHash,
      BigInt(0),
      PAY_INVOICE_OPERATION_TYPE,
    ],
  });

  return { from, to: accountAddress, data, stage: "REQUEST" };
}

/**
 * Pure helper: maps raw EVM revert hex data returned by Base Sepolia `eth_call`
 * to its verified Bloxchain EngineBlox custom error name and explanation.
 */
export function decodeEngineBloxErrorSelector(revertData?: string): {
  errorSelector?: Hex;
  errorName: string;
  errorDetail: string;
} {
  if (!revertData || !revertData.startsWith("0x") || revertData.length < 10) {
    return {
      errorName: "ExecutionReverted",
      errorDetail:
        "Live Base Sepolia BasicAccount reverted without custom error data.",
    };
  }
  const selector = revertData.slice(0, 10).toLowerCase() as Hex;
  const known = ENGINEBLOX_ERROR_SELECTORS[selector];
  if (known) {
    return {
      errorSelector: selector,
      errorName: known.name,
      errorDetail: `${known.detail} [selector ${selector}]`,
    };
  }
  return {
    errorSelector: selector,
    errorName: `CustomError(${selector})`,
    errorDetail: `Live Base Sepolia BasicAccount reverted with custom error selector ${selector}.`,
  };
}

interface JsonRpcResponse {
  result?: string;
  error?: {
    code?: number;
    message?: string;
    data?: string;
  };
}

async function callJsonRpc(
  rpcUrl: string,
  method: string,
  params: unknown[],
  timeoutMs: number,
): Promise<JsonRpcResponse> {
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`RPC HTTP ${res.status}`);
  }
  return (await res.json()) as JsonRpcResponse;
}

/**
 * Runs a real zero-gas `eth_call` directly against the deployed Bloxchain BasicAccount
 * on Base Sepolia (chainId 84532) and decodes the contract's live custom error or pass.
 */
export async function probeBasicAccountLive(
  intent: PaymentIntent,
  options?: {
    rpcUrl?: string;
    accountAddress?: Address;
    timeoutMs?: number;
  },
): Promise<LiveProbeResult> {
  const rpcUrl =
    options?.rpcUrl || process.env.RPC_URL || DEFAULT_PUBLIC_RPC_URL;
  const accountAddress = options?.accountAddress || LIVE_BASE_SEPOLIA.account;
  const timeoutMs = options?.timeoutMs ?? 8000;
  const call = buildBasicAccountProbeCall(intent, accountAddress);

  try {
    const [blockResp, callResp] = await Promise.all([
      callJsonRpc(rpcUrl, "eth_blockNumber", [], timeoutMs),
      callJsonRpc(
        rpcUrl,
        "eth_call",
        [{ from: call.from, to: call.to, data: call.data }, "latest"],
        timeoutMs,
      ),
    ]);

    const blockNumber = blockResp.result
      ? Number(BigInt(blockResp.result))
      : undefined;

    if (callResp.error) {
      const revertHex =
        typeof callResp.error.data === "string"
          ? callResp.error.data
          : undefined;
      const decoded = decodeEngineBloxErrorSelector(revertHex);
      return {
        reachable: true,
        contractDecision: {
          allowed: false,
          stage: call.stage,
          errorName: decoded.errorName,
          errorDetail: `${decoded.errorDetail}${blockNumber ? ` (Base Sepolia block #${blockNumber})` : ""}`,
          statusAfter: "UNDEFINED",
        },
        evidence: {
          method: "eth_call",
          network: "base-sepolia",
          chainId: TARGET_CHAIN_ID,
          contractAddress: accountAddress,
          callerAddress: call.from,
          blockNumber,
          reverted: true,
          errorSelector: decoded.errorSelector,
          errorName: decoded.errorName,
          fallbackUsed: false,
        },
      };
    }

    return {
      reachable: true,
      contractDecision: {
        allowed: true,
        stage: call.stage,
        statusAfter: "PENDING",
      },
      evidence: {
        method: "eth_call",
        network: "base-sepolia",
        chainId: TARGET_CHAIN_ID,
        contractAddress: accountAddress,
        callerAddress: call.from,
        blockNumber,
        reverted: false,
        fallbackUsed: false,
      },
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Base Sepolia RPC unreachable";
    return {
      reachable: false,
      contractDecision: {
        allowed: false,
        stage: call.stage,
        errorName: "RpcUnavailable",
        errorDetail: msg,
        statusAfter: "UNDEFINED",
      },
      evidence: {
        method: "eth_call",
        network: "base-sepolia",
        chainId: TARGET_CHAIN_ID,
        contractAddress: accountAddress,
        callerAddress: call.from,
        reverted: false,
        fallbackUsed: true,
      },
      rpcErrorMessage: msg,
    };
  }
}
