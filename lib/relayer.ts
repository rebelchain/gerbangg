import type { MetaTransaction } from '@bloxchain/sdk';
import type { Address, Hex } from 'viem';
import type { PrivateKeyAccount } from 'viem/accounts';
import {
  createAccountClients,
  createBaseSepoliaPublicClient,
  createRoleWalletClient,
  extractBloxchainRevertName,
} from './bloxchain';

export interface RelayerResult {
  ok: boolean;
  txHash?: Hex;
  innerStatus?: number;
  errorName?: string;
}

/**
 * Broadcaster relayer module (AGENTS.md §4 & §7).
 * Submits CHECKER-signed meta-transaction approvals via `approveTimeLockExecutionWithMetaTx`
 * and verifies the INNER execution status (never trusts outer receipt alone).
 */
export async function relaySignedApproval(params: {
  accountAddress: Address;
  signedMetaTx: MetaTransaction;
  broadcasterAccount: PrivateKeyAccount;
  rpcUrl?: string;
}): Promise<RelayerResult> {
  const publicClient = createBaseSepoliaPublicClient(params.rpcUrl);
  const walletClient = createRoleWalletClient(params.broadcasterAccount, params.rpcUrl);
  const { guard } = await createAccountClients(
    params.accountAddress,
    publicClient,
    walletClient,
    params.broadcasterAccount.address
  );

  try {
    const txResult = await guard.approveTimeLockExecutionWithMetaTx(params.signedMetaTx, {
      from: params.broadcasterAccount.address,
    });
    await guard.waitForTransactionAndAssertInner(txResult.hash);
    return {
      ok: true,
      txHash: txResult.hash,
    };
  } catch (err) {
    return {
      ok: false,
      errorName: extractBloxchainRevertName(err),
    };
  }
}
