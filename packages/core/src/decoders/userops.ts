import { type Hex, type Abi, decodeFunctionData, Address } from "viem";
import { decodeCallData, type DecodedCallData } from "./calldata.js";
import { semiModularAccountBytecodeAbi } from "@account-kit/smart-contracts";

export interface DecodedUserOp<abi extends Abi = Abi> {
  mainFunction: DecodedCallData<abi>;
  nestedCalls?: Array<{
    target: Address;
    value: string;
    decoded: DecodedCallData<abi>;
  }>;
}

const EXECUTE_BATCH_SELECTOR = "0x34fcd5be";
const EXECUTE_SELECTOR = "0xb61d27f6";

export function decodeUserOp(
  abi: Abi,
  selectorToName: Map<Hex, string>,
  callData: Hex
): DecodedUserOp {
  const selector = callData.slice(0, 10);

  if (selector === EXECUTE_BATCH_SELECTOR) {
    return decodeExecuteBatch(abi, selectorToName, callData);
  } else if (selector === EXECUTE_SELECTOR) {
    return decodeExecute(abi, selectorToName, callData);
  } else {
    const mainDecoded = decodeCallData(abi, selectorToName, callData);
    return { mainFunction: mainDecoded };
  }
}

function decodeExecuteBatch(
  abi: Abi,
  selectorToName: Map<Hex, string>,
  callData: Hex
): DecodedUserOp {
  const decoded = decodeFunctionData({
    abi: semiModularAccountBytecodeAbi,
    data: callData,
  });
  if (decoded.functionName !== "executeBatch") {
    throw new Error("Expected executeBatch function");
  }

  const [calls] = decoded.args;
  const selector = callData.substring(0, 10);

  const nestedCalls = calls.map((call) => ({
    target: call.target,
    value: call.value.toString(),
    decoded: decodeCallData(abi, selectorToName, call.data),
  }));

  // Create argsWithNames for executeBatch
  const abiFunction = semiModularAccountBytecodeAbi.find(
    (item) => item.type === "function" && item.name === "executeBatch"
  );
  const argsWithNames: Record<string, any> = {};
  if (abiFunction && abiFunction.type === "function") {
    abiFunction.inputs.forEach((input, index) => {
      const paramName = input.name || `param${index}`;
      argsWithNames[paramName] = (decoded.args as any)[index];
    });
  }

  return {
    mainFunction: {
      success: true,
      functionName: `SemiModularAccount.${decoded.functionName}`,
      selector: selector,
      args: decoded.args,
      argsWithNames,
      rawData: callData,
    },
    nestedCalls,
  };
}

function decodeExecute(
  abi: Abi,
  selectorToName: Map<Hex, string>,
  callData: Hex
): DecodedUserOp {
  const decoded = decodeFunctionData({
    abi: semiModularAccountBytecodeAbi,
    data: callData,
  });

  if (decoded.functionName !== "execute") {
    throw new Error("Expected execute function");
  }

  const [target, value, data] = decoded.args;
  const selector = callData.substring(0, 10);

  // Create argsWithNames for execute
  const abiFunction = semiModularAccountBytecodeAbi.find(
    (item) => item.type === "function" && item.name === "execute"
  );
  const argsWithNames: Record<string, any> = {};
  if (abiFunction && abiFunction.type === "function") {
    abiFunction.inputs.forEach((input, index) => {
      const paramName = input.name || `param${index}`;
      argsWithNames[paramName] = (decoded.args as any)[index];
    });
  }

  return {
    mainFunction: {
      success: true,
      functionName: `SemiModularAccount.${decoded.functionName}`,
      selector: selector,
      args: decoded.args,
      argsWithNames,
      rawData: callData,
    },
    nestedCalls: [
      {
        target,
        value: value.toString(),
        decoded: decodeCallData(abi, selectorToName, data),
      },
    ],
  };
}
