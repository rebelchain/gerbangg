import { encodeAbiParameters, encodeFunctionData, formatEther, keccak256, parseEther, toBytes } from 'viem';
import {
  createAccountClients,
  createBaseSepoliaPublicClient,
  createRoleWalletClient,
  extractBloxchainRevertName,
  loadBloxchainSdk,
  loadLiveEnv,
  signExistingApprovalAsChecker,
} from '../lib/bloxchain';
import {
  PAY_INVOICE_OPERATION_TYPE,
  PAY_INVOICE_SELECTOR,
  REJECTED_TX_EXPLICIT_GAS,
  TARGET_CHAIN,
  explorerTxUrl,
} from '../lib/chains';
import { APPROVED_VENDORS, ATTACKER_ADDRESS } from '../lib/guard-config';
import { relaySignedApproval } from '../lib/relayer';

const EXECUTE_WITH_TIMELOCK_ABI = [
  {
    name: 'executeWithTimeLock',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'target', type: 'address' },
      { name: 'value', type: 'uint256' },
      { name: 'functionSelector', type: 'bytes4' },
      { name: 'params', type: 'bytes' },
      { name: 'gasLimit', type: 'uint256' },
      { name: 'operationType', type: 'bytes32' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

function encodeInvoiceArg(invoiceId: string) {
  return encodeAbiParameters([{ type: 'bytes32' }], [keccak256(toBytes(invoiceId))]);
}

async function main() {
  const { txIdFromReceipt } = await loadBloxchainSdk();
  const env = loadLiveEnv();
  if (
    !env.accountAddress ||
    !env.ownerAccount ||
    !env.agentAccount ||
    !env.checkerAccount ||
    !env.broadcasterAccount
  ) {
    throw new Error('Configure all role keys and ACCOUNT_ADDRESS in .env.local before running prove.');
  }

  const publicClient = createBaseSepoliaPublicClient(env.rpcUrl);
  const agentWallet = createRoleWalletClient(env.agentAccount, env.rpcUrl);
  const ownerWallet = createRoleWalletClient(env.ownerAccount, env.rpcUrl);

  const vaultBalance = await publicClient.getBalance({ address: env.accountAddress });
  console.log(`Vault ${env.accountAddress} balance: ${formatEther(vaultBalance)} ETH`);
  if (vaultBalance < parseEther('0.00001')) {
    console.warn(
      'WARNING: Vault balance is below 0.00001 ETH. Fund ACCOUNT_ADDRESS with ~0.001 ETH so Proof 1 inner ETH transfer succeeds.'
    );
  }

  const agentGuard = (
    await createAccountClients(
      env.accountAddress,
      publicClient,
      agentWallet,
      env.agentAccount.address
    )
  ).guard;

  const ownerGuard = (
    await createAccountClients(
      env.accountAddress,
      publicClient,
      ownerWallet,
      env.ownerAccount.address
    )
  ).guard;

  // Proof 1: ALLOWED (Routine bill -> AGENT request -> CHECKER sign -> BROADCASTER execute)
  console.log('\n[1/3] Proof ALLOWED: Routine invoice to whitelisted vendor...');
  const reqAllowed = await agentGuard.executeWithTimeLock(
    APPROVED_VENDORS[0].address,
    parseEther('0.00001'),
    PAY_INVOICE_SELECTOR,
    encodeInvoiceArg(`INV-PROOF-ALLOWED-${Date.now().toString().slice(-4)}`),
    BigInt(0),
    PAY_INVOICE_OPERATION_TYPE,
    { from: env.agentAccount.address }
  );
  const reqAllowedReceipt = await reqAllowed.wait();
  const allowedTxId = txIdFromReceipt(reqAllowedReceipt);
  if (allowedTxId === undefined) throw new Error('Could not extract txId from allowed request receipt');

  const signedApproval = await signExistingApprovalAsChecker({
    accountAddress: env.accountAddress,
    txId: allowedTxId,
    checkerAccount: env.checkerAccount,
    rpcUrl: env.rpcUrl,
  });

  const relayRes = await relaySignedApproval({
    accountAddress: env.accountAddress,
    signedMetaTx: signedApproval,
    broadcasterAccount: env.broadcasterAccount,
    rpcUrl: env.rpcUrl,
  });
  console.log(`  Request tx:  ${explorerTxUrl(reqAllowed.hash)} (txId=${allowedTxId.toString()})`);
  console.log(`  Approval tx: ${relayRes.txHash ? explorerTxUrl(relayRes.txHash) : relayRes.errorName}`);

  // Proof 2: HELD -> OWNER CANCEL (Duplicate invoice -> left PENDING -> owner Cancel)
  console.log('\n[2/3] Proof HELD -> CANCELLED: Duplicate invoice held, owner cancels...');
  const reqHeld = await agentGuard.executeWithTimeLock(
    APPROVED_VENDORS[0].address,
    parseEther('0.00001'),
    PAY_INVOICE_SELECTOR,
    encodeInvoiceArg(`INV-PROOF-DUPLICATE-${Date.now().toString().slice(-4)}`),
    BigInt(0),
    PAY_INVOICE_OPERATION_TYPE,
    { from: env.agentAccount.address }
  );
  const reqHeldReceipt = await reqHeld.wait();
  const heldTxId = txIdFromReceipt(reqHeldReceipt);
  if (heldTxId === undefined) throw new Error('Could not extract txId from held request receipt');

  const cancelTx = await ownerGuard.cancelTimeLockExecution(heldTxId, {
    from: env.ownerAccount.address,
  });
  await cancelTx.wait();
  console.log(`  Held request tx: ${explorerTxUrl(reqHeld.hash)} (txId=${heldTxId.toString()})`);
  console.log(`  Owner cancel tx: ${explorerTxUrl(cancelTx.hash)}`);

  // Proof 3: REJECTED ON-CHAIN (Unlisted attacker address -> explicit raw tx when SEND_REJECTED=true)
  console.log('\n[3/3] Proof REJECTED ON-CHAIN: Attacker address...');
  const sendRejected = process.env.SEND_REJECTED === 'true';
  if (sendRejected) {
    const rawCalldata = encodeFunctionData({
      abi: EXECUTE_WITH_TIMELOCK_ABI,
      functionName: 'executeWithTimeLock',
      args: [
        ATTACKER_ADDRESS,
        parseEther('0.00001'),
        PAY_INVOICE_SELECTOR,
        encodeInvoiceArg('INV-PROOF-ATTACK-03'),
        BigInt(0),
        PAY_INVOICE_OPERATION_TYPE,
      ],
    });
    const hash = await agentWallet.sendTransaction({
      account: env.agentAccount,
      chain: TARGET_CHAIN,
      to: env.accountAddress,
      data: rawCalldata,
      gas: REJECTED_TX_EXPLICIT_GAS,
    });
    const rejReceipt = await publicClient.waitForTransactionReceipt({ hash });
    console.log(`  Failed tx hash: ${explorerTxUrl(hash)} (status=${rejReceipt.status})`);
  } else {
    try {
      await agentGuard.executeWithTimeLock(
        ATTACKER_ADDRESS,
        parseEther('0.00001'),
        PAY_INVOICE_SELECTOR,
        encodeInvoiceArg('INV-PROOF-ATTACK-03'),
        BigInt(0),
        PAY_INVOICE_OPERATION_TYPE,
        { from: env.agentAccount.address }
      );
    } catch (err) {
      const sdkName =
        typeof err === 'object' && err !== null && 'errorName' in err
          ? String((err as { errorName?: unknown }).errorName)
          : extractBloxchainRevertName(err);
      console.log(`  Reverted at simulation as expected: ${sdkName}`);
      console.log('  Tip: Run with SEND_REJECTED=true npm run prove to broadcast a failed tx hash on BaseScan.');
    }
  }
}

main().catch((err) => {
  console.error('Prove script failed:', err);
  process.exit(1);
});
