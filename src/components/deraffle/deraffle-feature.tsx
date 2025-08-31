import { WalletButton } from '../solana/solana-provider'
import { DeraffleCreate, DeraffleProgram, DeraffleProgramExplorerLink } from './deraffle-ui'
import { AppHero } from '../app-hero'
import { useWalletUi } from '@wallet-ui/react'

export default function DeraffleFeature() {
  const { account } = useWalletUi()

  if (!account) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="hero py-[64px]">
          <div className="hero-content text-center">
            <WalletButton />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <AppHero title="Deraffle" subtitle={'Run the program by clicking the "Run program" button.'}>
        <p className="mb-6">
          <DeraffleProgramExplorerLink />
        </p>
        <DeraffleCreate />
      </AppHero>
      <DeraffleProgram />
    </div>
  )
}
