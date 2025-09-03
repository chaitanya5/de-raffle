// Here we export some useful types and functions for interacting with the Anchor program.
import { address } from 'gill'
import { SolanaClusterId } from '@wallet-ui/react'
import { DERAFFLE_PROGRAM_ADDRESS } from './client/js'
import DeraffleIDL from '../target/idl/deraffle.json'

// Re-export the generated IDL and type
export { DeraffleIDL }

// This is a helper function to get the program ID for the Deraffle program depending on the cluster.
export function getDeraffleProgramId(cluster: SolanaClusterId) {
  switch (cluster) {
    case 'solana:devnet':
    case 'solana:testnet':
      // This is the program ID for the Deraffle program on devnet and testnet.
      return address('BcxbvXF1oU6KmhPjUnby33Smez1Ux1AqBuuG1m9L3wnj')
    case 'solana:mainnet':
    default:
      return DERAFFLE_PROGRAM_ADDRESS
  }
}

export * from './client/js'
