import deployments from "@towns-protocol/generated/config/deployments.json";
import type { Address } from "viem";

export type Environment = "alpha" | "omega";

export interface DeploymentAddresses {
  [key: string]: Address;
}

export function getDeployments(env: Environment): DeploymentAddresses {
  const envConfig = deployments[env as keyof typeof deployments];

  if (!envConfig) {
    throw new Error(`Unknown environment: ${env}. Must be 'alpha' or 'omega'`);
  }

  const baseAddresses = (envConfig as any).base?.addresses || {};
  const riverAddresses = (envConfig as any).river?.addresses || {};

  // Flatten all addresses into a single map
  const allAddresses: DeploymentAddresses = {};

  for (const [key, value] of Object.entries(baseAddresses)) {
    if (typeof value === "string") {
      allAddresses[key] = value as Address;
    } else if (typeof value === "object" && value !== null) {
      // Handle nested objects like utils
      for (const [nestedKey, nestedValue] of Object.entries(value)) {
        if (typeof nestedValue === "string") {
          allAddresses[nestedKey] = nestedValue as Address;
        }
      }
    }
  }

  for (const [key, value] of Object.entries(riverAddresses)) {
    if (typeof value === "string") {
      allAddresses[key] = value as Address;
    }
  }

  return allAddresses;
}

export function getChainId(env: Environment): number {
  const envConfig = deployments[env as keyof typeof deployments];
  return (envConfig as any)?.base?.chainId || 8453;
}

export function getEnvironmentName(env: Environment): string {
  return env === "alpha" ? "Base Sepolia (Testnet)" : "Base (Mainnet)";
}
