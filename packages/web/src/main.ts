import Alpine from "alpinejs";
import {
  decodeUserOp,
  loadTownsABIs,
  getEnvironmentName,
  type Environment,
} from "@ops-debugger/core";
import { isHex, type Hex } from "viem";

const environment: Environment = (import.meta.env.VITE_ENVIRONMENT ||
  "omega") as Environment;
const { mergedAbi, selectorToName, knownContracts } =
  loadTownsABIs(environment);

// Alpine.js component
Alpine.data("opDebugger", () => ({
  title: `UserOp Debugger (${environment})`,
  environment,
  calldataInput: "",
  calldataResult: null as any,
  revertInput: "",
  revertResult: null as any,

  init() {
    // Set page title
    document.title = `UserOp Debugger - ${getEnvironmentName(environment)}`;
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
