import {
  OFFICIAL_CONTRACTS,
  OFFICIAL_MINT_GAS_LIMIT,
  PAY_INVOICE_OPERATION_NAME,
  PAY_INVOICE_OPERATION_TYPE,
  PAY_INVOICE_SELECTOR,
  PAY_INVOICE_SIGNATURE,
  TARGET_CHAIN_ID,
  TARGET_CHAIN_KEY,
} from '../lib/chains';

async function main() {
  const sdk = await import('@bloxchain/sdk');

  console.log('=== Gerbangg Bloxchain SDK v2.0.2 / Contracts v2.0.0 Inspection ===\n');
  console.log(`Target Network: ${TARGET_CHAIN_KEY} (chainId ${TARGET_CHAIN_ID})`);
  console.log('Official CreateX Catalog:', OFFICIAL_CONTRACTS);
  console.log('BasicFactory Mint Send Gas Limit:', OFFICIAL_MINT_GAS_LIMIT.toString());
  console.log('\nGuarded Vendor Payment Schema:');
  console.log({
    signature: PAY_INVOICE_SIGNATURE,
    selector: PAY_INVOICE_SELECTOR,
    operationName: PAY_INVOICE_OPERATION_NAME,
    operationType: PAY_INVOICE_OPERATION_TYPE,
  });
  console.log('\nGUARD_CONTROLLER_FUNCTION_SELECTORS:', sdk.GUARD_CONTROLLER_FUNCTION_SELECTORS);
  console.log('\nRUNTIME_RBAC_FUNCTION_SELECTORS:', sdk.RUNTIME_RBAC_FUNCTION_SELECTORS);
  console.log('\nTxAction:', sdk.TxAction);
  console.log('\nTxStatus:', sdk.TxStatus);
  console.log('\nGAS_ENVELOPE:', sdk.GAS_ENVELOPE);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
