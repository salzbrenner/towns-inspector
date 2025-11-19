#!/usr/bin/env bun

import { decodeErrorResult, isHex, type Hex } from "viem";
import { loadTownsABIs, type Environment } from "@towns-inspector/core";

async function main() {
  const args = process.argv.slice(2);
  let environment: Environment = "omega";
  let revertData: string | undefined;

  // Parse arguments
  for (const arg of args) {
    if (arg === "--alpha" || arg === "-a") {
      environment = "alpha";
    } else if (arg === "--omega" || arg === "-o") {
      environment = "omega";
    } else if (!revertData) {
      revertData = arg;
    }
  }

  if (!revertData || !isHex(revertData)) {
    console.error("Usage: bun run src/cli/decode-revert.ts [--alpha|--omega] <revert-data>");
    console.error("Example: bun run src/cli/decode-revert.ts --alpha 0xf1739e70");
    console.error("");
    console.error("Options:");
    console.error("  --alpha, -a    Use alpha environment (Base Sepolia testnet)");
    console.error("  --omega, -o    Use omega environment (Base mainnet) [default]");
    process.exit(1);
  }

  const { mergedAbi } = loadTownsABIs(environment);

  console.log("\n🔍 Decoding revert data...\n");
  console.log(`Revert Data: ${revertData}`);
  console.log(`Selector: ${revertData.slice(0, 10)}\n`);

  const selector = revertData.slice(0, 10);

  let decoded = false;
  try {
    const result = decodeErrorResult({
      abi: mergedAbi,
      data: revertData,
    });

    console.log(`✅ Successfully decoded:\n`);
    console.log(`   Error Name: ${result.errorName}`);

    if (result.args && result.args.length > 0) {
      console.log(`   Arguments:`);
      result.args.forEach((arg: unknown, i: number) => {
        const displayValue =
          typeof arg === "bigint"
            ? arg.toString()
            : typeof arg === "object"
              ? JSON.stringify(arg)
              : String(arg);
        console.log(
          `     [${i}]: ${displayValue.slice(0, 100)}${displayValue.length > 100 ? "..." : ""}`
        );
      });
    } else {
      console.log(`   No arguments`);
    }
    decoded = true;
  } catch (e) {}

  if (!decoded) {
    console.log("❌ Unknown error selector (not in loaded ABIs)");
    console.log("\n🔍 Checking online signature databases...");

    let foundOnline = false;

    try {
      const response = await fetch(
        `https://api.openchain.xyz/signature-database/v1/lookup?function=${selector}&filter=true`
      );
      const data: any = await response.json();

      if (data.ok && data.result?.function?.[selector]?.length > 0) {
        console.log("\n✅ Found in OpenChain:");
        data.result.function[selector].forEach((result: any) => {
          console.log(`   - ${result.name}`);
        });
        foundOnline = true;
      }
    } catch (e) {}

    if (!foundOnline) {
      try {
        const response = await fetch(
          `https://www.4byte.directory/api/v1/signatures/?hex_signature=${selector}`
        );
        const data: any = await response.json();

        if (data.results && data.results.length > 0) {
          console.log("\n✅ Found in 4byte.directory:");
          data.results.forEach((result: any) => {
            console.log(`   - ${result.text_signature}`);
          });
          foundOnline = true;
        }
      } catch (e) {}
    }

    if (!foundOnline) {
      console.log("   No matches found in signature databases");
    }

    console.log("\nThis could be:");
    console.log("  - A custom error not in the loaded ABIs");
    console.log("  - A panic code (check if it's a Panic error)");
    console.log("  - A revert string (check if it starts with 0x08c379a0)");

    if (revertData.startsWith("0x08c379a0")) {
      console.log("\n💡 This looks like a revert string (Error(string))");
      try {
        const decoded = decodeErrorResult({
          abi: [
            {
              type: "error",
              name: "Error",
              inputs: [{ name: "message", type: "string" }],
            },
          ],
          data: revertData,
        });
        console.log(`   Message: "${decoded.args[0]}"`);
      } catch (e) {
        console.log("   Failed to decode message");
      }
    } else if (revertData.startsWith("0x4e487b71")) {
      console.log("\n💡 This is a Panic error");
      try {
        const decoded = decodeErrorResult({
          abi: [
            {
              type: "error",
              name: "Panic",
              inputs: [{ name: "code", type: "uint256" }],
            },
          ],
          data: revertData,
        });
        const code = decoded.args[0];
        console.log(`   Panic Code: ${code}`);
        console.log(`   Meaning: ${getPanicCodeMeaning(Number(code))}`);
      } catch (e) {
        console.log("   Failed to decode panic code");
      }
    }
  }

  console.log("\n✓ Done\n");
}

function getPanicCodeMeaning(code: number): string {
  const panicCodes: Record<number, string> = {
    0x00: "Generic compiler panic",
    0x01: "Assertion failed",
    0x11: "Arithmetic overflow/underflow",
    0x12: "Division by zero",
    0x21: "Invalid enum value",
    0x22: "Invalid storage byte array",
    0x31: "Pop on empty array",
    0x32: "Array index out of bounds",
    0x41: "Out of memory",
    0x51: "Invalid internal function",
  };
  return panicCodes[code] || "Unknown panic code";
}

main();
