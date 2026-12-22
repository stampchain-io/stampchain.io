/**
 * Issue #1352: the SRC-20/OLGA compose fee came from a vsize estimate about
 * 21% below the signed transaction's real vsize, so the effective fee rate
 * landed under the requested satsPerVB.
 *
 * These tests sign real transactions offline (nothing is broadcast) and
 * compare their vsize with the estimate the UTXO selection prices the fee on.
 */
import * as bitcoin from "bitcoinjs-lib";
import * as ecc from "tiny-secp256k1";
import { assert, assertEquals } from "@std/assert";
import { OptimalUTXOSelection } from "$server/services/utxo/optimalUtxoSelection.ts";
import type { BasicUTXO, Output, ScriptType } from "$lib/types/index.d.ts";

bitcoin.initEccLib(ecc);
const network = bitcoin.networks.bitcoin;
const DUST = 420;

function hex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function keyFromSeed(seed: number) {
  const privateKey = new Uint8Array(32);
  privateKey[31] = seed;
  privateKey[0] = 1;
  const publicKey = ecc.pointFromScalar(privateKey, true)!;
  return {
    publicKey,
    sign: (hash: Uint8Array) => ecc.sign(hash, privateKey),
  };
}

function p2wpkhScript(seed: number): Uint8Array {
  return bitcoin.payments.p2wpkh({
    pubkey: keyFromSeed(seed).publicKey,
    network,
  })
    .output!;
}

/** An OLGA-style P2WSH data output (34-byte script). */
function p2wshDataScript(seed: number): Uint8Array {
  const hash = new Uint8Array(32).fill(seed);
  return bitcoin.payments.p2wsh({ hash, network }).output!;
}

/**
 * Sign a transaction with `inputCount` P2WPKH inputs, the recipient, the
 * OLGA data outputs, and a P2WPKH change output; return its real vsize.
 */
function signedVsize(inputCount: number, outputScripts: Uint8Array[]): number {
  const signer = keyFromSeed(7);
  const ownScript = bitcoin.payments.p2wpkh({
    pubkey: signer.publicKey,
    network,
  })
    .output!;
  const psbt = new bitcoin.Psbt({ network });
  for (let i = 0; i < inputCount; i++) {
    const txid = new Uint8Array(32).fill(i + 1);
    psbt.addInput({
      hash: txid,
      index: i,
      witnessUtxo: { script: ownScript, value: 100_000n },
    });
  }
  for (const script of outputScripts) {
    psbt.addOutput({ script, value: BigInt(DUST) });
  }
  psbt.addOutput({ script: ownScript, value: 50_000n }); // change
  for (let i = 0; i < inputCount; i++) psbt.signInput(i, signer);
  psbt.finalizeAllInputs();
  return psbt.extractTransaction(true).virtualSize();
}

function asOutputs(scripts: Uint8Array[]): Output[] {
  return scripts.map((script) => ({ script: hex(script), value: DUST }));
}

function shape(chunks: number): Uint8Array[] {
  const scripts = [p2wpkhScript(3)]; // recipient
  for (let i = 0; i < chunks; i++) scripts.push(p2wshDataScript(i + 10));
  return scripts;
}

Deno.test("#1352 issue shape: 1 P2WPKH in, recipient + 3 OLGA + change is 270 vB", () => {
  const scripts = shape(3);
  const real = signedVsize(1, scripts);
  const estimate = OptimalUTXOSelection.estimateSignedVsize(
    ["P2WPKH"],
    asOutputs(scripts),
  );
  // The mainnet tx in the issue (af1cf8ca…) is 270 vB; the old estimate was 213.
  assert(real >= 269 && real <= 270, `signed vsize ${real}`);
  assertEquals(estimate, 270);
});

Deno.test("#1352 estimate covers the signed vsize, within 1 vB per input", () => {
  for (const inputs of [1, 2, 3, 5]) {
    for (const chunks of [1, 2, 3, 6, 12]) {
      const scripts = shape(chunks);
      const real = signedVsize(inputs, scripts);
      const types: ScriptType[] = Array.from(
        { length: inputs },
        () => "P2WPKH",
      );
      const estimate = OptimalUTXOSelection.estimateSignedVsize(
        types,
        asOutputs(scripts),
      );
      assert(
        estimate >= real,
        `${inputs} in / ${chunks} chunks: estimate ${estimate} < signed ${real}`,
      );
      assert(
        estimate - real <= inputs + 1,
        `${inputs} in / ${chunks} chunks: estimate ${estimate} far above signed ${real}`,
      );
    }
  }
});

Deno.test("#1352 selection fee gives at least the requested rate on the signed tx", () => {
  for (const feeRate of [1, 2.5, 10, 37]) {
    const scripts = shape(3);
    const utxos: BasicUTXO[] = [
      { txid: "01".repeat(32), vout: 0, value: 100_000, scriptType: "P2WPKH" },
    ];
    const result = OptimalUTXOSelection.selectUTXOs(
      utxos,
      asOutputs(scripts),
      feeRate,
    );
    assertEquals(result.inputs.length, 1);
    const real = signedVsize(1, scripts);
    const effective = result.fee / real;
    assert(
      effective >= feeRate,
      `rate ${feeRate}: fee ${result.fee} on ${real} vB is ${
        effective.toFixed(3)
      } sat/vB`,
    );
  }
});

Deno.test("#1352 output sizing: script bytes first, address type second", () => {
  const p2wsh = OptimalUTXOSelection.estimateSignedVsize([], [
    { script: hex(p2wshDataScript(1)), value: DUST },
  ]);
  const p2wpkh = OptimalUTXOSelection.estimateSignedVsize([], [
    { script: hex(p2wpkhScript(1)), value: DUST },
  ]);
  assertEquals(p2wsh - p2wpkh, 12); // 43 vB vs 31 vB

  // A non-hex placeholder script falls back to P2WPKH (31 vB).
  const placeholder = OptimalUTXOSelection.estimateSignedVsize([], [
    { script: "mock_script", value: DUST },
  ]);
  assertEquals(placeholder, p2wpkh);

  const taprootByAddress = OptimalUTXOSelection.estimateSignedVsize([], [
    {
      address: "bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr",
      value: DUST,
    },
  ]);
  assertEquals(taprootByAddress - p2wpkh, 12);
});
