import Alpine from "alpinejs";
import {
  decodeUserOp,
  loadTownsABIs,
  getEnvironmentName,
  getWalletLinkInfo,
  type Environment,
} from "@towns-inspector/core";
import { isHex, isAddress, type Hex, type Address } from "viem";

const environment: Environment = (import.meta.env.VITE_ENVIRONMENT ||
  "omega") as Environment;
const { mergedAbi, selectorToName, knownContracts } =
  loadTownsABIs(environment);

// Alpine.js component
Alpine.data("opDebugger", () => ({
  title: `Towns Inspector (${environment})`,
  environment,
  calldataInput: "",
  calldataResult: null as any,
  revertInput: "",
  revertResult: null as any,
  walletLinkInput: "",
  walletLinkResult: null as any,

  init() {
    // Set page title
    document.title = `Towns Inspector - ${getEnvironmentName(environment)}`;
    console.log(`✓ Loaded with environment: ${environment}`);
  },

  decodeCalldata() {
    if (!this.calldataInput) return;

    if (!isHex(this.calldataInput)) {
      alert("Invalid calldata");
      return;
    }

    try {
      const result = decodeUserOp(
        mergedAbi,
        selectorToName,
        this.calldataInput
      );
      this.calldataResult = result;
      console.log("Decoded:", result);
    } catch (error) {
      console.error("Decode error:", error);
      alert(
        "Failed to decode calldata: " +
          (error instanceof Error ? error.message : String(error))
      );
    }
  },

  decodeRevert() {
    if (!this.revertInput) return;

    this.revertResult = "<p>Revert decoding coming soon...</p>";
  },

  async lookupWalletLink() {
    if (!this.walletLinkInput) return;

    if (!isAddress(this.walletLinkInput)) {
      alert("Invalid address");
      return;
    }

    try {
      const result = await getWalletLinkInfo(
        this.walletLinkInput.toLowerCase() as Address,
        environment
      );
      this.walletLinkResult = result;
      console.log("Wallet Link Info:", result);
    } catch (error) {
      console.error("Wallet link error:", error);
      alert(
        "Failed to lookup wallet link: " +
          (error instanceof Error ? error.message : String(error))
      );
    }
  },

  formatValue(value: any): string {
    if (typeof value === "bigint") {
      return value.toString();
    }
    if (Array.isArray(value)) {
      // Format arrays with newlines for readability if they have objects
      if (value.length > 0 && typeof value[0] === "object") {
        return value.map((v, i) => `[${i}] ${this.formatValue(v)}`).join("\n");
      }
      return `[${value.map(v => this.formatValue(v)).join(", ")}]`;
    }
    if (typeof value === "object" && value !== null) {
      const str = JSON.stringify(value, (_, v) => 
        typeof v === "bigint" ? v.toString() : v
      , 2); // Add indentation
      return str;
    }
    const str = String(value);
    return str;
  },

  getContractName(address: string): string | null {
    const name = knownContracts.get(address.toLowerCase() as Hex);
    return name || null;
  },
}));

// Start Alpine
Alpine.start();

// Add x-cloak styles to hide elements until Alpine loads
const style = document.createElement("style");
style.textContent = "[x-cloak] { display: none !important; }";
document.head.appendChild(style);
