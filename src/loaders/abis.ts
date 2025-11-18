import { Address, Hex, toFunctionSelector, type AbiItem } from "viem";
import { TOWNS_ABIS } from "../generated/abis.js";

export interface LoadedABIs {
  mergedAbi: AbiItem[];
  selectorToName: Map<Hex, string>;
  knownContracts: Map<Address, string>;
}

export function loadTownsABIs(): LoadedABIs {
  const mergedAbi: AbiItem[] = [];
  const selectorToName = new Map<Hex, string>();
  const knownContracts = new Map<Address, string>();

  for (const [contractName, abi] of Object.entries(TOWNS_ABIS)) {
    const abiArray = abi;
    for (const item of abiArray) {
      mergedAbi.push(item);

      if (item.type === "function") {
        const selector = toFunctionSelector(item);
        selectorToName.set(selector, `${contractName}.${item.name}`);
      }
    }
  }

  knownContracts.set("0x9978c826b883a855de80921f662e9d681bfd6932", "Towns");

  console.log("✓ Loaded Towns Protocol ABIs");
  console.log(`  - ${Object.keys(TOWNS_ABIS).length} contracts`);
  console.log(`  - ${selectorToName.size} function selectors`);

  return { mergedAbi, selectorToName, knownContracts };
}
