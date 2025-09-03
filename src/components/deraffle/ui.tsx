import { useState } from 'react'
import { ellipsify, useWalletUi } from '@wallet-ui/react'
import { useWalletUiSigner } from '../solana/use-wallet-ui-signer'
import { Button } from '@/components/ui/button'
import { ExplorerLink } from '@/components/cluster/cluster-ui'
import { useDeraffleProgramId, processTransaction, getGameAccounts } from './deraffle-data-access'
import { Input } from '@/components/ui/input'
import { AppModal } from '../app-modal'
import { Label } from '@radix-ui/react-label'
import { Address } from 'gill'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { generateRandomAlphanumeric } from '@/lib/utils'
import {
  Game,
  getDeraffleProgramId,
  GAME_DISCRIMINATOR,
  getGameDecoder,
  getBuyTicketInstruction,
  getInitializeGameInstructionAsync,
  getEndGameInstruction,
  getPrizeClaimInstruction,
} from '@project/anchor'

export function DeraffleProgramExplorerLink() {
  const programId = useDeraffleProgramId()
  return <ExplorerLink address={programId.toString()} label={ellipsify(programId.toString())} />
}

// Reusable component for a button to initialize a game
function GameButtonInitialize() {
  const signer = useWalletUiSigner()
  const { client } = useWalletUi()

  const [formData, setFormData] = useState({ ticketPrice: "", endTime: "" })

  const handleSubmit = async () => {
    if (!signer || !client) {
      console.error("Wallet not connected.")
      return;
    }
    const endTimeSeconds = Math.floor(new Date(formData.endTime).getTime() / 1000);
    const randomID = generateRandomAlphanumeric(5);
    const ix = await getInitializeGameInstructionAsync({
      organizer: signer,
      seed: randomID,
      ticketPrice: parseInt(formData.ticketPrice),
      endTime: BigInt(endTimeSeconds),
    });
    await processTransaction(signer, client, [ix])
    setFormData({ ticketPrice: "", endTime: "" })
  }

  return (
    <AppModal
      title="Create Game"
      submit={handleSubmit}
    >
      <div className="flex flex-col gap-4">
        <div>
          <Label htmlFor="ticketPrice">Ticket price (lamports)</Label>
          <Input
            id='ticketPrice'
            type="number"
            min="1"
            value={formData.ticketPrice}
            onChange={(e) => setFormData(prev => ({ ...prev, ticketPrice: e.target.value }))}
          />
        </div>
        <div>
          <Label htmlFor="endTime">End Time (at least 2 min in future) </Label>
          <Input
            id='endTime'
            type="datetime-local"
            value={formData.endTime}
            onChange={(e) => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
          />
        </div>
      </div>
    </AppModal>
  )
}

function GameList() {
  const { client } = useWalletUi()
  const programId = useDeraffleProgramId()
  const [games, setGames] = useState<Array<{ address: Address, data: Game }>>([])

  const refresh = async () => {
    const fetchedGames = await getGameAccounts(client, programId)
    setGames(fetchedGames)
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
      {games.map(game => (
        <Card key={game.address.toString()}>
          <CardHeader>
            <CardTitle>Game #{ellipsify(game.address.toString())}</CardTitle>
            <CardDescription>
              Tickets Sold: {game.data.participants.length} / {game.data.totalTickets}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p>Ticket Price: {game.data.ticketPrice.toString()} Lamports</p>
            <p>Ends: {new Date(Number(game.data.endTime) * 1000).toLocaleString()}</p>
            {game.data.winner ? (
              <p className="font-semibold text-green-500">Winner: {ellipsify(game.data.winner.toString())}</p>
            ) : (
              <p className="font-semibold text-blue-500">Status: In Progress</p>
            )}
            <div className="flex justify-between mt-4">
              <Button>Buy Ticket</Button>
              <Button>End Game</Button>
              <Button>Claim Prize</Button>
            </div>
          </CardContent>
        </Card>
      ))}
      <Button onClick={refresh}>Refresh Games</Button>
    </div>
  )
}

export function DeraffleProgram() {
  return (
    <div className="p-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">DeRaffle</h2>
        <div className="flex items-center gap-2">
          <GameButtonInitialize />
          <DeraffleProgramExplorerLink />
        </div>
      </div>
      <GameList />
    </div>
  )
}