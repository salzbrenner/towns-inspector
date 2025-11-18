#!/usr/bin/env bun

import { isHex, type Hex } from "viem";
import { decodeUserOp } from "../decoders/userops.js";
import { loadTownsABIs } from "../loaders/abis.js";

function main() {
  const callData = process.argv[2];

  if (!callData || !isHex(callData)) {
    console.error("Usage: bun run src/cli/decode.ts <calldata>");
    console.error("Example: bun run src/cli/decode.ts 0x34fcd5be...");
    process.exit(1);
  }

  const { mergedAbi, selectorToName, knownContracts } = loadTownsABIs();

  console.log("\n🔍 Decoding UserOp calldata...\n");
  const result = decodeUserOp(mergedAbi, selectorToName, callData);

  console.log("Main Function:");
  if (result.mainFunction.success) {
    console.log(`  ✓ ${result.mainFunction.functionName}`);
    console.log(`  Selector: ${result.mainFunction.selector}`);
  } else {
    console.log(`  ✗ ${result.mainFunction.error}`);
    console.log(`  Selector: ${result.mainFunction.selector}`);
  }

  if (result.nestedCalls && result.nestedCalls.length > 0) {
    console.log(`\n📦 Nested Calls (${result.nestedCalls.length}):\n`);

    result.nestedCalls.forEach((call, index) => {
      console.log(`  [${index + 1}] Target: ${call.target}`);
      console.log(`      Value: ${call.value}`);

      if (call.decoded.success) {
        console.log(`      ✓ Function: ${call.decoded.functionName}`);
        console.log(`      Selector: ${call.decoded.selector}`);

        if (call.decoded.args) {
          console.log(`      Args:`);
          for (const [key, value] of Object.entries(call.decoded.args)) {
            const displayValue =
              typeof value === "bigint"
                ? value.toString()
                : typeof value === "object"
                  ? JSON.stringify(value)
                  : String(value);
            console.log(
              `        ${key}: ${displayValue.slice(0, 100)}${displayValue.length > 100 ? "..." : ""}`
            );
          }
        }
      } else {
        console.log(`      ✗ ${call.decoded.error}`);
        console.log(`      Selector: ${call.decoded.selector}`);
      }

      const contractName = knownContracts.get(call.target.toLowerCase() as Hex);
      if (contractName) {
        console.log(`      📍 Contract: ${contractName}`);
      }
      console.log();
    });
  }

  console.log("✓ Done\n");
}

main();
