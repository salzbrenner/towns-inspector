import { Address, Hex, toFunctionSelector, type AbiItem } from "viem";
import { TOWNS_ABIS } from "../generated/abis.js";
import { getDeployments, type Environment } from "./deployments.js";

export interface LoadedABIs {
  mergedAbi: AbiItem[];
  selectorToName: Map<Hex, string>;
  knownContracts: Map<Address, string>;
  environment: Environment;
}

export function loadTownsABIs(environment: Environment = 'omega'): LoadedABIs {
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

  // Load contract addresses from deployments
  const deployments = getDeployments(environment);
  
  // Map known contract addresses with friendly names
  const contractNameMap: Record<string, string> = {
    spaceFactory: 'SpaceFactory',
    space: 'Space',
    baseRegistry: 'BaseRegistry',
    appRegistry: 'AppRegistry',
    riverRegistry: 'RiverRegistry',
    entryPoint: 'EntryPoint',
    towns: 'Towns',
  };

  for (const [key, address] of Object.entries(deployments)) {
    const name = contractNameMap[key] || key;
    if (address) {
      knownContracts.set(address.toLowerCase() as Address, name);
    }
  }

  console.log(`✓ Loaded Towns Protocol ABIs (${environment})`);
  console.log(`  - ${Object.keys(TOWNS_ABIS).length} contracts`);
  console.log(`  - ${selectorToName.size} function selectors`);
  console.log(`  - ${knownContracts.size} known contract addresses`);

  return { mergedAbi, selectorToName, knownContracts, environment };
}
