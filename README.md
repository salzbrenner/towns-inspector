# Towns Protocol UserOp Debugger

A pure TypeScript + Bun CLI tool for decoding Towns Protocol UserOperation calldata and revert errors.

## Features

- ✅ **Calldata Decoder** - Decodes UserOp calldata including nested executeBatch calls
- ✅ **Revert Decoder** - Decodes error/revert data with online signature lookup
- ✅ **Pure TypeScript** - 100% TypeScript, fully typed
- ✅ **Auto-generated ABIs** - 84 ABIs from Towns Protocol contracts
- ✅ **Fast** - Uses Bun for instant execution

## Quick Start

```bash
# Decode UserOp calldata
bun run decode '<calldata>'

# Decode revert/error data
bun run decode-revert '<revert-data>'
```

## Installation

```bash
# Install dependencies
bun install

# Generate ABI re-exports
bun run generate
```

## Usage

### Decode Calldata

Decodes UserOperation calldata, including nested `executeBatch` and `execute` calls:

```bash
bun run decode '0x34fcd5be00000000...'
```

Output:
```
🔍 Decoding UserOp calldata...

Main Function:
  ✓ SemiModularAccount.executeBatch
  Selector: 0x34fcd5be

📦 Nested Calls (2):

  [1] Target: 0x1234...
      Value: 0
      ✓ Function: MockWalletLink.linkCallerToRootKey
      Selector: 0x2f461453
      Args:
        rootKey: 0x5678...

  [2] Target: 0x9978...
      Value: 0
      ✓ Function: MembershipFacet.joinSpace
      Selector: 0x7be80e5e
      📍 Contract: Towns

✓ Done
```

### Decode Revert Data

Decodes error/revert data from failed transactions:

```bash
bun run decode-revert '0xf1739e70'
```

Output:
```
🔍 Decoding revert data...

Revert Data: 0xf1739e70
Selector: 0xf1739e70

❌ Unknown error selector (not in loaded ABIs)

🔍 Checking online signature databases...

✅ Found in OpenChain:
   - RiverPoints__CheckInPeriodNotPassed()

✓ Done
```

Supports:
- Custom errors from loaded ABIs
- Custom errors from OpenChain/4byte.directory
- Revert strings `Error(string)`
- Panic errors with code meanings

## Project Structure

```
src/
├── cli/
│   ├── decode.ts           # Calldata decoder CLI
│   └── decode-revert.ts    # Revert decoder CLI
├── decoders/
│   ├── ABIDecoder.ts       # Generic ABI-based decoder
│   ├── UserOpDecoder.ts    # UserOp-specific decoder
│   └── modularAccountHelpers.ts  # Modular account helpers
├── registry/
│   ├── ABIRegistry.ts      # Function selector → ABI mapping
│   └── ContractRegistry.ts # Address → contract name mapping
├── loaders/
│   └── TownsABILoader.ts   # Loads all ABIs into registries
├── types/
│   ├── common.ts
│   └── userop.ts
└── generated/
    └── abis.ts             # Auto-generated from packages

scripts/
└── generate-abis.ts        # Generates ABI exports
```

## ABIs Included

- **83 ABIs** from `@towns-protocol/generated` (Towns Protocol contracts)
- **1 ABI** from `@account-kit/smart-contracts` (Modular account)
- **Total: 469 function selectors**

## Development

```bash
# Type check
bun run typecheck

# Watch mode
bun run dev

# Build
bun run build

# Clean build artifacts
bun run clean
```

## How It Works

### Calldata Decoder
1. Tries to decode as modular account `executeBatch` or `execute` first
2. Extracts nested calls from the batch
3. Decodes each inner call's data using the full ABI registry
4. Shows function names, arguments, and contract info

### Revert Decoder
1. Checks loaded ABIs for matching error signatures
2. Queries OpenChain signature database for unknown selectors
3. Falls back to 4byte.directory if needed
4. Detects common patterns (Panic errors, revert strings)

## Dependencies

- `@towns-protocol/generated@0.0.415` - 83 Towns contract ABIs
- `@account-kit/smart-contracts@4.78.0` - Modular account ABI
- `viem@2.39.2` - Ethereum utilities
- `bun` - Runtime and package manager

## License

MIT
