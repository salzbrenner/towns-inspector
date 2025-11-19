import { type Address, type Hex, createPublicClient, http } from "viem";
import { base, baseSepolia } from "viem/chains";
import WalletLinkAbi from "@towns-protocol/generated/dev/abis/WalletLink.abi";
import { getDeployments, type Environment } from "../loaders/deployments.js";

export interface WalletLinkInfo {
  queriedAddress: Address;
  rootKey: Address;
  linkedWallets: Address[];
  isRootKey: boolean;
  smartAccounts: {
    [address: Address]: boolean;
  };
}

export async function getWalletLinkInfo(
  address: Address,
  environment: Environment = "omega",
  walletLinkAddress?: Address
): Promise<WalletLinkInfo> {
  const chain = environment === "alpha" ? baseSepolia : base;
  
  // Use spaceFactory address as WalletLink contract
  const deployments = getDeployments(environment);
  const contractAddress = walletLinkAddress || deployments.spaceFactory;

  const client = createPublicClient({
    chain,
    transport: http(),
  });

  // First, check if this address is a linked wallet (has a root key)
  const rootKey = await client.readContract({
    address: contractAddress,
    abi: WalletLinkAbi,
    functionName: "getRootKeyForWallet",
    args: [address],
  });

  // If rootKey is zero address, this address might be a root key itself
  const isZeroAddress = rootKey === "0x0000000000000000000000000000000000000000";

  let finalRootKey: Address;
  let isRootKey: boolean;

  if (isZeroAddress) {
    // This address might be a root key - try to get its linked wallets
    finalRootKey = address;
    isRootKey = true;
  } else {
    // This is a linked wallet
    finalRootKey = rootKey as Address;
    isRootKey = false;
  }

  // Get all linked wallets for the root key
  const linkedWallets = await client.readContract({
    address: contractAddress,
    abi: WalletLinkAbi,
    functionName: "getWalletsByRootKey",
    args: [finalRootKey],
  });

  // Check which addresses are smart accounts by checking if they have code
  const allAddresses = [finalRootKey, ...(linkedWallets as Address[])];
  const smartAccounts: { [address: Address]: boolean } = {};
  
  await Promise.all(
    allAddresses.map(async (addr) => {
      const code = await client.getCode({ address: addr });
      smartAccounts[addr] = code !== undefined && code !== "0x";
    })
  );

  return {
    queriedAddress: address,
    rootKey: finalRootKey,
    linkedWallets: linkedWallets as Address[],
    isRootKey,
    smartAccounts,
  };
}
