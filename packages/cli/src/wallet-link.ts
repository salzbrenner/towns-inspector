#!/usr/bin/env node
import { getWalletLinkInfo, type Environment } from "@towns-inspector/core";
import type { Address } from "viem";

const args = process.argv.slice(2);

if (args.length === 0) {
  console.log("Usage: bun run wallet-link [--alpha|--omega] <address>");
  console.log("\nLookup wallet linking information for an address.");
  console.log(
    "The address can be either a root key or a linked wallet.\n"
  );
  console.log("Options:");
  console.log("  --alpha    Use alpha environment (Base Sepolia testnet)");
  console.log("  --omega    Use omega environment (Base mainnet) [default]");
  console.log("\nExample:");
  console.log("  bun run wallet-link --alpha 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb");
  process.exit(1);
}

// Parse environment flag
let environment: Environment = "omega";
let address: string | undefined;

for (const arg of args) {
  if (arg === "--alpha") {
    environment = "alpha";
  } else if (arg === "--omega") {
    environment = "omega";
  } else if (!address) {
    address = arg;
  }
}

if (!address) {
  console.error("Error: Address is required");
  process.exit(1);
}

async function main() {
  try {
    console.log(`\n🔍 Looking up wallet links for: ${address}`);
    console.log(`Environment: ${environment}\n`);

    const info = await getWalletLinkInfo(address as Address, environment);

    console.log("📊 Results:");
    console.log("─".repeat(60));
    
    if (info.isRootKey) {
      const isSmartAccount = info.smartAccounts[info.rootKey];
      console.log(`\n✓ This address IS the root key ${isSmartAccount ? "(Smart Account)" : "(EOA)"}`);
    } else {
      console.log(`\n→ This address is a linked wallet`);
      const isSmartAccount = info.smartAccounts[info.rootKey];
      console.log(`\n🔑 Root Key: ${info.rootKey} ${isSmartAccount ? "(Smart Account)" : "(EOA)"}`);
    }

    console.log(`\n🔗 All Linked Wallets (${info.linkedWallets.length}):`);
    if (info.linkedWallets.length === 0) {
      console.log("  (none)");
    } else {
      info.linkedWallets.forEach((wallet, index) => {
        const marker = wallet.toLowerCase() === info.queriedAddress.toLowerCase() ? " ← (you)" : "";
        const isSmartAccount = info.smartAccounts[wallet];
        const accountType = isSmartAccount ? "Smart Account" : "EOA";
        console.log(`  [${index + 1}] ${wallet} (${accountType})${marker}`);
      });
    }

    console.log("\n" + "─".repeat(60));
    console.log("\n✨ Summary:");
    console.log(`   Root Key: ${info.rootKey}`);
    console.log(`   Total Linked Wallets: ${info.linkedWallets.length}`);
    console.log();
  } catch (error) {
    console.error("\n❌ Error:", error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

main();
