import {
  decodeFunctionData,
  type Hex,
  type Abi,
  DecodeFunctionDataReturnType,
} from "viem";

export interface DecodedCallData<abi extends Abi> {
  success: boolean;
  functionName?: string;
  args?: DecodeFunctionDataReturnType<abi>["args"];
  selector?: string;
  error?: string;
  rawData: Hex;
}

export function decodeCallData(
  abi: Abi,
  selectorToName: Map<string, string>,
  callData: Hex
): DecodedCallData<typeof abi> {
  if (!callData || callData === "0x") {
    return {
      success: false,
      error: "Empty calldata",
      rawData: callData,
    };
  }

  const selector = callData.slice(0, 10);
  const functionName = selectorToName.get(selector);

  if (!functionName) {
    return {
      success: false,
      error: `Unknown function selector: ${selector}`,
      selector,
      rawData: callData,
    };
  }

  try {
    const decoded = decodeFunctionData({
      abi,
      data: callData,
    });

    return {
      success: true,
      functionName,
      args: decoded.args,
      selector,
      rawData: callData,
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to decode: ${error instanceof Error ? error.message : String(error)}`,
      selector,
      rawData: callData,
    };
  }
}
