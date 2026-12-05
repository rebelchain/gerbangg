  import type { GuardConfigAction, RoleConfigAction } from '@bloxchain/sdk';
  import { keccak256, toBytes } from 'viem';
  import {
    createAccountClients,
    createBaseSepoliaPublicClient,
    createRoleWalletClient,
    loadBloxchainSdk,
    loadLiveEnv,
    probeLivePolicyReadiness,
  } from '../lib/bloxchain';
  import {
    BUILT_IN_ROLE_HASHES,
    CUSTOM_ROLE_HASHES,
    OFFICIAL_CONTRACTS,
    PAY_INVOICE_OPERATION_NAME,
    PAY_INVOICE_SELECTOR,
    PAY_INVOICE_SIGNATURE,
    PROTOCOL_SELECTORS,
    ROLE_NAMES,
    explorerTxUrl,
  } from '../lib/chains';
  import { APPROVED_VENDORS } from '../lib/guard-config';

  async function main() {
    const {
      GuardConfigActionType,
      RoleConfigActionType,
      TxAction,
      createBitmapFromActions,
      encodeRegisterFunction,
      encodeAddTargetToWhitelist,
      guardConfigBatchExecutionParams,
      encodeCreateRole,
      encodeAddWallet,
      encodeAddFunctionToRole,
      roleConfigBatchExecutionParams,
      metaTxDeadlineFor,
      formatFlowReadiness,
    } = await loadBloxchainSdk();

    const env = loadLiveEnv();
    if (
      !env.accountAddress ||
      !env.ownerAccount ||
      !env.broadcasterAccount ||
      !env.agentAccount ||
      !env.checkerAccount
    ) {
      throw new Error(
        'Missing env vars. Set ACCOUNT_ADDRESS, OWNER_PRIVATE_KEY, AGENT_PRIVATE_KEY, CHECKER_PRIVATE_KEY, BROADCASTER_PRIVATE_KEY in .env.local.'
      );
    }

    const publicClient = createBaseSepoliaPublicClient(env.rpcUrl);
    const broadcasterWallet = createRoleWalletClient(env.broadcasterAccount, env.rpcUrl);
    const { guard, rbac, metaSigner } = await createAccountClients(
      env.accountAddress,
      publicClient,
      broadcasterWallet,
      env.ownerAccount.address
    );

    // 1. Idempotent Guard Config Batch: register payInvoice(bytes32) + whitelist approved vendors
    const supportedFunctions = (await guard.getSupportedFunctions()).map((s) => s.toLowerCase());
    const guardActions: GuardConfigAction[] = [];

    if (!supportedFunctions.includes(PAY_INVOICE_SELECTOR.toLowerCase())) {
      guardActions.push({
        actionType: GuardConfigActionType.REGISTER_FUNCTION,
        data: encodeRegisterFunction(
          publicClient,
          OFFICIAL_CONTRACTS.guardControllerDefinitions,
          PAY_INVOICE_SIGNATURE,
          PAY_INVOICE_OPERATION_NAME,
          [
            TxAction.EXECUTE_TIME_DELAY_REQUEST,
            TxAction.EXECUTE_TIME_DELAY_CANCEL,
            TxAction.SIGN_META_APPROVE,
            TxAction.EXECUTE_META_APPROVE,
          ]
        ),
      });
    }

    let existingTargets: string[] = [];
    if (supportedFunctions.includes(PAY_INVOICE_SELECTOR.toLowerCase())) {
      existingTargets = (
        await guard.getFunctionWhitelistTargets(PAY_INVOICE_SELECTOR, env.ownerAccount.address)
      ).map((a) => a.toLowerCase());
    }

    for (const vendor of APPROVED_VENDORS) {
      if (!existingTargets.includes(vendor.address.toLowerCase())) {
        guardActions.push({
          actionType: GuardConfigActionType.ADD_TARGET_TO_WHITELIST,
          data: encodeAddTargetToWhitelist(
            publicClient,
            OFFICIAL_CONTRACTS.guardControllerDefinitions,
            PAY_INVOICE_SELECTOR,
            vendor.address
          ),
        });
      }
    }

    if (guardActions.length > 0) {
      const execParams = guardConfigBatchExecutionParams(
        publicClient,
        OFFICIAL_CONTRACTS.guardControllerDefinitions,
        guardActions
      );
      const deadline = await metaTxDeadlineFor(publicClient, BigInt(600));
      const metaTxParams = await guard.createMetaTxParams(
        env.accountAddress,
        PROTOCOL_SELECTORS.GUARD_CONFIG_BATCH_META_SELECTOR,
        TxAction.SIGN_META_REQUEST_AND_APPROVE,
        deadline,
        BigInt(0),
        env.ownerAccount.address
      );
      const unsigned = await metaSigner.createUnsignedMetaTransactionForNew(
        {
          requester: env.ownerAccount.address,
          target: env.accountAddress,
          value: BigInt(0),
          gasLimit: BigInt(0),
          operationType: keccak256(toBytes('CONTROLLER_CONFIG_BATCH')),
          executionSelector: PROTOCOL_SELECTORS.GUARD_CONFIG_BATCH_EXECUTE_SELECTOR,
          executionParams: execParams,
        },
        metaTxParams
      );
      const sig = await env.ownerAccount.sign({ hash: unsigned.message });
      const signed = await metaSigner.createSignedMetaTransactionWithSignature(unsigned, sig);
      const tx = await guard.guardConfigBatchRequestAndApprove(signed, {
        from: env.broadcasterAccount.address,
        gas: BigInt(3_500_000),
      });
      await guard.waitForTransactionAndAssertInner(tx.hash);
      console.log(`Guard batch applied (${guardActions.length} actions): ${explorerTxUrl(tx.hash)}`);
    } else {
      console.log('Guard config already up to date.');
    }

    // 2. Idempotent RBAC Batch: CREATE_ROLE AGENT/CHECKER, ADD_WALLET, and step+gate grants
    const existingRoles = (await rbac.getSupportedRoles()).map((r) => r.toLowerCase());
    const roleActions: RoleConfigAction[] = [];
    const defAddr = OFFICIAL_CONTRACTS.runtimeRBACDefinitions;

    if (!existingRoles.includes(CUSTOM_ROLE_HASHES.AGENT.toLowerCase())) {
      roleActions.push({
        actionType: RoleConfigActionType.CREATE_ROLE,
        data: encodeCreateRole(publicClient, defAddr, ROLE_NAMES.AGENT, BigInt(3)),
      });
      roleActions.push({
        actionType: RoleConfigActionType.ADD_WALLET,
        data: encodeAddWallet(publicClient, defAddr, CUSTOM_ROLE_HASHES.AGENT, env.agentAccount.address),
      });
      roleActions.push({
        actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
        data: encodeAddFunctionToRole(publicClient, defAddr, CUSTOM_ROLE_HASHES.AGENT, {
          functionSelector: PROTOCOL_SELECTORS.EXECUTE_WITH_TIMELOCK_SELECTOR,
          grantedActionsBitmap: createBitmapFromActions([TxAction.EXECUTE_TIME_DELAY_REQUEST]),
        }),
      });
      roleActions.push({
        actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
        data: encodeAddFunctionToRole(publicClient, defAddr, CUSTOM_ROLE_HASHES.AGENT, {
          functionSelector: PAY_INVOICE_SELECTOR,
          grantedActionsBitmap: createBitmapFromActions([TxAction.EXECUTE_TIME_DELAY_REQUEST]),
        }),
      });
    }

    if (!existingRoles.includes(CUSTOM_ROLE_HASHES.CHECKER.toLowerCase())) {
      roleActions.push({
        actionType: RoleConfigActionType.CREATE_ROLE,
        data: encodeCreateRole(publicClient, defAddr, ROLE_NAMES.CHECKER, BigInt(3)),
      });
      roleActions.push({
        actionType: RoleConfigActionType.ADD_WALLET,
        data: encodeAddWallet(publicClient, defAddr, CUSTOM_ROLE_HASHES.CHECKER, env.checkerAccount.address),
      });
      roleActions.push({
        actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
        data: encodeAddFunctionToRole(publicClient, defAddr, CUSTOM_ROLE_HASHES.CHECKER, {
          functionSelector: PROTOCOL_SELECTORS.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR,
          grantedActionsBitmap: createBitmapFromActions([TxAction.SIGN_META_APPROVE]),
        }),
      });
      roleActions.push({
        actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
        data: encodeAddFunctionToRole(publicClient, defAddr, CUSTOM_ROLE_HASHES.CHECKER, {
          functionSelector: PAY_INVOICE_SELECTOR,
          grantedActionsBitmap: createBitmapFromActions([TxAction.SIGN_META_APPROVE]),
        }),
      });
    }

    // Ensure BROADCASTER_ROLE has EXECUTE_META_APPROVE on PAY_INVOICE_SELECTOR
    const broadcasterPerms = await rbac.getActiveRolePermissions(BUILT_IN_ROLE_HASHES.BROADCASTER_ROLE);
    const broadcasterHasPay = broadcasterPerms.some(
      (p) => p.functionSelector.toLowerCase() === PAY_INVOICE_SELECTOR.toLowerCase()
    );
    if (!broadcasterHasPay) {
      roleActions.push({
        actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
        data: encodeAddFunctionToRole(publicClient, defAddr, BUILT_IN_ROLE_HASHES.BROADCASTER_ROLE, {
          functionSelector: PAY_INVOICE_SELECTOR,
          grantedActionsBitmap: createBitmapFromActions([TxAction.EXECUTE_META_APPROVE]),
        }),
      });
    }

    // Ensure OWNER_ROLE has EXECUTE_TIME_DELAY_CANCEL on PAY_INVOICE_SELECTOR
    const ownerPerms = await rbac.getActiveRolePermissions(BUILT_IN_ROLE_HASHES.OWNER_ROLE);
    const ownerHasPay = ownerPerms.some(
      (p) => p.functionSelector.toLowerCase() === PAY_INVOICE_SELECTOR.toLowerCase()
    );
    if (!ownerHasPay) {
      roleActions.push({
        actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
        data: encodeAddFunctionToRole(publicClient, defAddr, BUILT_IN_ROLE_HASHES.OWNER_ROLE, {
          functionSelector: PAY_INVOICE_SELECTOR,
          grantedActionsBitmap: createBitmapFromActions([TxAction.EXECUTE_TIME_DELAY_CANCEL]),
        }),
      });
    }

    if (roleActions.length > 0) {
      const execParams = roleConfigBatchExecutionParams(publicClient, defAddr, roleActions);
      const deadline = await metaTxDeadlineFor(publicClient, BigInt(600));
      const metaTxParams = await rbac.createMetaTxParams(
        env.accountAddress,
        PROTOCOL_SELECTORS.ROLE_CONFIG_BATCH_META_SELECTOR,
        TxAction.SIGN_META_REQUEST_AND_APPROVE,
        deadline,
        BigInt(0),
        env.ownerAccount.address
      );
      const unsigned = await metaSigner.createUnsignedMetaTransactionForNew(
        {
          requester: env.ownerAccount.address,
          target: env.accountAddress,
          value: BigInt(0),
          gasLimit: BigInt(0),
          operationType: keccak256(toBytes('ROLE_CONFIG_BATCH')),
          executionSelector: PROTOCOL_SELECTORS.ROLE_CONFIG_BATCH_EXECUTE_SELECTOR,
          executionParams: execParams,
        },
        metaTxParams
      );
      const sig = await env.ownerAccount.sign({ hash: unsigned.message });
      const signed = await metaSigner.createSignedMetaTransactionWithSignature(unsigned, sig);
      const tx = await rbac.roleConfigBatchRequestAndApprove(signed, {
        from: env.broadcasterAccount.address,
        gas: BigInt(6_000_000),
      });
      await rbac.waitForTransactionAndAssertInner(tx.hash);
      console.log(`RBAC batch applied (${roleActions.length} actions): ${explorerTxUrl(tx.hash)}`);
    } else {
      console.log('RBAC configuration already up to date.');
    }

    // 3. Read-back verification via flowReadiness
    const probe = await probeLivePolicyReadiness(
      env.accountAddress,
      env.ownerAccount.address,
      APPROVED_VENDORS.map((v) => v.address),
      env.rpcUrl
    );
    console.log('\n=== flowReadiness Verification ===');
    console.log(formatFlowReadiness(probe.readiness));
    if (!probe.readiness.open) {
      process.exitCode = 1;
    }
  }

  main().catch((err) => {
    console.error('Configure failed:', err);
    process.exit(1);
  });
