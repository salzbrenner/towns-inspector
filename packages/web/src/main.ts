import { decodeUserOp, loadTownsABIs } from '@ops-debugger/core'
import type { Hex } from 'viem'

const { mergedAbi, selectorToName, knownContracts } = loadTownsABIs()

// Decode calldata form
const decodeForm = document.getElementById('decode-form') as HTMLFormElement
const calldataInput = document.getElementById('calldata') as HTMLInputElement
const resultContainer = document.getElementById('result-container') as HTMLElement
const resultDiv = document.getElementById('result') as HTMLElement

decodeForm.addEventListener('submit', (e) => {
  e.preventDefault()
  
  const calldata = calldataInput.value.trim()
  
  if (!calldata) {
    return
  }

  const result = decodeUserOp(mergedAbi, selectorToName, calldata as Hex)
  
  // Display result
  resultContainer.style.display = 'block'
  resultDiv.innerHTML = formatCalldataResult(result)
})

function formatCalldataResult(result: any): string {
  let html = '<h3>Main Function</h3>'
  
  if (result.mainFunction.success) {
    html += `<p><strong>✓ ${result.mainFunction.functionName}</strong></p>`
    html += `<p><code>Selector: ${result.mainFunction.selector}</code></p>`
  } else {
    html += `<p><strong>✗ ${result.mainFunction.error}</strong></p>`
    if (result.mainFunction.selector) {
      html += `<p><code>Selector: ${result.mainFunction.selector}</code></p>`
    }
  }

  if (result.nestedCalls && result.nestedCalls.length > 0) {
    html += `<h3>Nested Calls (${result.nestedCalls.length})</h3>`
    
    result.nestedCalls.forEach((call: any, index: number) => {
      html += `<details>`
      html += `<summary><strong>[${index + 1}] ${call.decoded.functionName || 'Unknown'}</strong></summary>`
      html += `<p>Target: <code>${call.target}</code></p>`
      html += `<p>Value: ${call.value}</p>`
      
      if (call.decoded.success) {
        html += `<p>Selector: <code>${call.decoded.selector}</code></p>`
        
        if (call.decoded.args) {
          html += '<h4>Arguments:</h4><ul>'
          for (const [key, value] of Object.entries(call.decoded.args)) {
            const displayValue = typeof value === 'bigint' ? value.toString() : 
                                typeof value === 'object' ? JSON.stringify(value) : 
                                String(value)
            html += `<li><strong>${key}:</strong> <code>${displayValue.slice(0, 100)}${displayValue.length > 100 ? '...' : ''}</code></li>`
          }
          html += '</ul>'
        }
      } else {
        html += `<p>Error: ${call.decoded.error}</p>`
      }
      
      const contractName = knownContracts.get(call.target.toLowerCase() as Hex)
      if (contractName) {
        html += `<p>📍 Contract: ${contractName}</p>`
      }
      
      html += `</details>`
    })
  }

  return html
}

// TODO: Add revert data decoder similar to above
console.log('UserOp Debugger loaded')
