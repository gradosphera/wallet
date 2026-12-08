import type { Address } from '@ton/core';
import type { OnApiUpdate, ApiAccountWithMnemonic } from '../types';

import chains from '../chains';
import {
  derivePostQuantumKeyHashes,
  buildReserveKeysV2Cell,
} from '../chains/ton/postQuantum';
import { fetchStoredAccount, fetchStoredTonWallet } from '../common/accounts';
import { ApiTransactionError } from '../types';
import { fetchMnemonic } from './wallet';

let onUpdate: OnApiUpdate;

export function initPostQuantumMethods(_onUpdate: OnApiUpdate) {
  onUpdate = _onUpdate;
}

const { ton } = chains;

const POST_QUANTUM_REGISTRATION_AMOUNT = 1_000_000n; // 0.001 TON in nanoton

/**
 * Prepare post-quantum key registration:
 * 1. Decrypt mnemonic from storage
 * 2. Derive post-quantum key hashes
 * 3. Estimate fee for self-transfer transaction
 */
export async function preparePostQuantumRegistration(
  accountId: string,
  password: string,
): Promise<{
  mlDsa44HashHex: string;
  slhDsaHashHex: string;
  fee: bigint;
  amount: bigint;
}> {
  const mnemonic = await fetchMnemonic(accountId, password);
  if (!mnemonic) {
    throw new Error('Failed to fetch mnemonic');
  }

  // Derive post-quantum key hashes
  const { mlDsa44HashHex, slhDsaHashHex } = await derivePostQuantumKeyHashes(mnemonic, password);

  // Get wallet address for fee estimation
  const { address } = await fetchStoredTonWallet(accountId);

  // Build a test Cell for fee estimation
  const mlDsa44HashBuffer = Buffer.from(mlDsa44HashHex, 'hex');
  const slhDsaHashBuffer = Buffer.from(slhDsaHashHex, 'hex');
  const testCell = buildReserveKeysV2Cell(
    { hash: new Uint8Array(32), toString: () => '' } as Address,
    mlDsa44HashBuffer,
    slhDsaHashBuffer,
  );

  // Estimate fee using checkTransactionDraft
  const draftResult = await ton.checkTransactionDraft({
    accountId,
    amount: POST_QUANTUM_REGISTRATION_AMOUNT,
    toAddress: address,
    data: testCell,
  });

  if ('error' in draftResult) {
    throw new Error(`Fee estimation failed: ${draftResult.error}`);
  }

  const fee = draftResult.fee ?? 0n;

  return {
    mlDsa44HashHex,
    slhDsaHashHex,
    fee,
    amount: POST_QUANTUM_REGISTRATION_AMOUNT,
  };
}

/**
 * Submit post-quantum key registration transaction:
 * 1. Decrypt mnemonic
 * 2. Derive post-quantum key hashes (re-verify)
 * 3. Build Cell from confirmed hashes
 * 4. Send self-transfer transaction with Cell payload
 */
export async function submitPostQuantumRegistration(
  accountId: string,
  password: string,
  mlDsa44HashHex: string,
  slhDsaHashHex: string,
): Promise<{ transactionHash: string }> {
  const mnemonic = await fetchMnemonic(accountId, password);
  if (!mnemonic) {
    throw new Error('Failed to fetch mnemonic');
  }

  // Re-derive to verify consistency
  const { mlDsa44HashHex: derivedMlDsa44Hash, slhDsaHashHex: derivedSlhDsaHash } =
    await derivePostQuantumKeyHashes(mnemonic, password);

  if (derivedMlDsa44Hash !== mlDsa44HashHex || derivedSlhDsaHash !== slhDsaHashHex) {
    throw new Error('Hash mismatch: derived hashes do not match provided hashes');
  }

  // Get wallet address
  const storedAccount = await fetchStoredAccount<ApiAccountWithMnemonic>(accountId);
  const { address: selfAddress } = storedAccount.ton;

  // Build the Cell from confirmed hashes
  const mlDsa44HashBuffer = Buffer.from(mlDsa44HashHex, 'hex');
  const slhDsaHashBuffer = Buffer.from(slhDsaHashHex, 'hex');
  const cell = buildReserveKeysV2Cell(
    { hash: new Uint8Array(32), toString: () => '' } as Address,
    mlDsa44HashBuffer,
    slhDsaHashBuffer,
  );

  // Submit self-transfer transaction
  const result = await ton.submitTransfer({
    accountId,
    password,
    toAddress: selfAddress,
    amount: POST_QUANTUM_REGISTRATION_AMOUNT,
    data: cell,
  });

  if ('error' in result) {
    return { transactionHash: result.error };
  }

  return { transactionHash: result.msgHashNormalized };
}
