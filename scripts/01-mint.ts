import { formatEther } from 'viem';
import {
  createBaseSepoliaPublicClient,
  createOfficialBasicFactory,
  createRoleWalletClient,
  loadBloxchainSdk,
  loadLiveEnv,
} from '../lib/bloxchain';
import {
  OFFICIAL_CONTRACTS,
  OFFICIAL_MINT_GAS_LIMIT,
  TIMELOCK_PERIOD_SEC,
  explorerAddressUrl,
  explorerTxUrl,
} from '../lib/chains';

async function main() {
  const { assertOwnedAccount } = await loadBloxchainSdk();
  const env = loadLiveEnv();
  if (!env.ownerAccount || !env.broadcasterAccount || !env.recoveryAddress) {
    throw new Error(
      'Missing env vars. Set OWNER_PRIVATE_KEY, BROADCASTER_PRIVATE_KEY, and RECOVERY_ADDRESS in .env.local.'
    );
  }

  const distinct = new Set([
    env.ownerAccount.address.toLowerCase(),
    env.broadcasterAccount.address.toLowerCase(),
    env.recoveryAddress.toLowerCase(),
  ]);
  if (distinct.size !== 3) {
    throw new Error('OWNER, BROADCASTER, and RECOVERY must be three distinct addresses.');
  }

  const publicClient = createBaseSepoliaPublicClient(env.rpcUrl);
  const ownerWallet = createRoleWalletClient(env.ownerAccount, env.rpcUrl);
  const balance = await publicClient.getBalance({ address: env.ownerAccount.address });

  console.log(`Owner EOA:       ${env.ownerAccount.address} (${formatEther(balance)} ETH)`);
  console.log(`Broadcaster EOA: ${env.broadcasterAccount.address}`);
  console.log(`Recovery addr:   ${env.recoveryAddress}`);
  console.log(`BasicFactory:    ${OFFICIAL_CONTRACTS.basicFactory}`);
  console.log(`Mint gas limit:  ${OFFICIAL_MINT_GAS_LIMIT.toString()}`);

  const factory = await createOfficialBasicFactory(publicClient, ownerWallet);
  const tx = await factory.cloneBlox(
    {
      initialOwner: env.ownerAccount.address,
      broadcaster: env.broadcasterAccount.address,
      recovery: env.recoveryAddress,
      timeLockPeriodSec: TIMELOCK_PERIOD_SEC,
    },
    {
      from: env.ownerAccount.address,
      gas: OFFICIAL_MINT_GAS_LIMIT,
    }
  );

  console.log(`Mint tx sent:    ${tx.hash}`);
  console.log(`Explorer:        ${explorerTxUrl(tx.hash)}`);

  const receipt = await tx.wait();
  const accountAddress = factory.cloneAddressFromReceipt(receipt);
  if (!accountAddress) {
    throw new Error('Failed to parse BloxCloned address from mint receipt.');
  }

  await assertOwnedAccount(publicClient, accountAddress, env.ownerAccount.address);

  console.log('\n=== Mint Verified ===');
  console.log(`ACCOUNT_ADDRESS=${accountAddress}`);
  console.log(`Explorer:        ${explorerAddressUrl(accountAddress)}`);
  console.log('Add ACCOUNT_ADDRESS and NEXT_PUBLIC_ACCOUNT_ADDRESS to .env.local, then run `npm run configure`.');
}

main().catch((err) => {
  console.error('Mint failed:', err);
  process.exit(1);
});
