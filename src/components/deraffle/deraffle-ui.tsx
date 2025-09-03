import { useState, useEffect } from 'react'
import { ellipsify, useWalletUi } from '@wallet-ui/react'
import { useWalletUiSigner } from '../solana/use-wallet-ui-signer'
import { Button } from '@/components/ui/button'
import { ExplorerLink } from '@/components/cluster/cluster-ui'
import { useDeraffleProgramId, processTransaction, getGameAccounts } from './deraffle-data-access'
import { Input } from '@/components/ui/input'
import { AppModal } from '../app-modal'
import { Label } from '@radix-ui/react-label'
import { Address, Instruction } from 'gill'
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

// Reusable component for displaying a single game/raffle card
function GameCard({ game, onUpdate }: { game: { address: Address, data: Game }, onUpdate: () => void }) {
  const signer = useWalletUiSigner();
  const { client } = useWalletUi();
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      const endTime = Number(game.data.endTime);
      const remaining = endTime - now;

      if (remaining > 0) {
        const hours = Math.floor(remaining / 3600);
        const minutes = Math.floor((remaining % 3600) / 60);
        const seconds = remaining % 60;
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
      } else {
        setTimeLeft('Ended');
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [game.data.endTime]);

  const handleBuyTicket = async () => {
    if (!signer || !client) return;
    const ix = getBuyTicketInstruction({ buyer: signer, game: game.address });
    await processTransaction(signer, client, [ix]);
    onUpdate();
  };

  const handleEndGame = async () => {
    if (!signer || !client) return;
    const ix = getEndGameInstruction({ game: game.address });
    await processTransaction(signer, client, [ix]);
    onUpdate();
  };

  const handleClaimPrize = async () => {
    if (!signer || !client) return;
    const ix = getPrizeClaimInstruction({ game: game.address, winner: signer });
    await processTransaction(signer, client, [ix]);
    onUpdate();
  };

  const nowInSeconds = Math.floor(Date.now() / 1000);

  return (
    <Card>
      <CardHeader>
        <CardTitle>#{ellipsify(game.data.seed.toString())}</CardTitle>
        <CardDescription>
          Organizer: {ellipsify(game.data.organizer.toString())}<br />
          Tickets Sold: {game.data.totalTickets}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <p>Ticket Price: {game.data.ticketPrice.toString()} Lamports</p>
        <p>Ends: {new Date(Number(game.data.endTime) * 1000).toLocaleString()}</p>
        <p className="font-semibold">Time Left: {timeLeft}</p>

        {
          game.data.ended && game.data.winner.__option === "Some" ? (
            <p className="font-semibold text-green-500">
              Winner: {game.data.winner.value ? ellipsify(game.data.winner.value.toString()) : 'N/A'}
            </p>
          ) :
            !game.data.ended && game.data.winner.__option === "None" && game.data.participants.length < 2 && timeLeft == 'Ended' ? (<p className="font-semibold text-red-500">
              Status: CANCELLED (Min 2 participants required)
            </p>) :
              // null
              (
                <p className="font-semibold text-blue-500">Status: In Progress</p>
              )
        }

        <div className="flex justify-between mt-4">
          {nowInSeconds < Number(game.data.endTime) && !game.data.ended && (
            <Button onClick={handleBuyTicket}>Buy Ticket</Button>
          )}
          {nowInSeconds >= Number(game.data.endTime) && !game.data.ended && game.data.participants.length > 1 && (
            <Button onClick={handleEndGame}>Reveal Winner</Button>
          )}
          {!game.data.claimed && game.data.winner.__option === "Some" && signer?.address.toString() === game.data.winner.value.toString() && (
            <Button onClick={handleClaimPrize}>Claim Prize</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function GameList() {
  // function GameList({ games, refreshGames }: { games: any[], refreshGames: () => void }) {


  const { client } = useWalletUi();
  const programId = useDeraffleProgramId();
  const [games, setGames] = useState<Array<{ address: Address, data: Game }>>([]);

  const refreshGames = async () => {
    const fetchedGames = await getGameAccounts(client, programId);
    fetchedGames.map((game, index) => {
      console.log('fetchedGames', index, game);
    })
    setGames(fetchedGames);
  };

  useEffect(() => {
    refreshGames();
  }, [client, programId]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
      {games.map(game => (
        <GameCard key={game.address.toString()} game={game} onUpdate={refreshGames} />
      ))}
    </div>
  );
}

function GameListOld() {
  const signer = useWalletUiSigner()
  const { client } = useWalletUi()
  const programId = useDeraffleProgramId()
  const [games, setGames] = useState<Array<{ address: Address, data: Game }>>([])

  const refreshGames = async () => {
    const fetchedGames = await getGameAccounts(client, programId)
    fetchedGames.map(game => {
      console.log('fetchedGames', game);
    })
    setGames(fetchedGames)
  }

  // Use useEffect to fetch games on page load
  useEffect(() => {
    refreshGames();
  }, [client, programId]);

  const handleBuyTicket = async (gameAddress: Address) => {
    if (!signer || !client) return;

    const ix = getBuyTicketInstruction({
      buyer: signer,
      game: gameAddress,
    })

    await processTransaction(signer, client, [ix])
    await refreshGames();
  }

  const handleEndGame = async (gameAddress: Address) => {
    if (!signer || !client) return;

    const ix = getEndGameInstruction({
      game: gameAddress,
    });
    await processTransaction(signer, client, [ix]);
    await refreshGames();
  };

  const handleClaimPrize = async (gameAddress: Address) => {
    if (!signer || !client) return;

    const ix = getPrizeClaimInstruction({
      winner: signer,
      game: gameAddress,
    });
    await processTransaction(signer, client, [ix]);
    await refreshGames();
  };

  const nowInSeconds = Math.floor(Date.now() / 1000);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
      {games.map(game => (
        <Card key={game.address.toString()}>
          <CardHeader>
            <CardTitle>#{ellipsify(game.data.seed.toString())}</CardTitle>
            <CardDescription>
              Organizer: <ExplorerLink address={game.data.organizer.toString()} label={ellipsify(game.data.organizer.toString())} /><br />
              Tickets Sold: {game.data.totalTickets}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p>Ticket Price: {game.data.ticketPrice.toString()} Lamports</p>
            <p>Ends: {new Date(Number(game.data.endTime) * 1000).toLocaleString()}</p>
            {game.data.winner !== null ? (
              // Case 3: Winner has been selected
              <p className="font-semibold text-green-500">Winner: {ellipsify(game.data.winner.toString())}</p>
            ) : (
              // Case 1 & 2: No winner yet
              <p className="font-semibold text-blue-500">Status: In Progress</p>
            )}

            <div className="flex justify-between mt-4">
              {/* Conditional rendering of buttons */}
              {nowInSeconds < Number(game.data.endTime) && !game.data.ended && (
                // Condition 1: Raffle is active
                <Button onClick={() => handleBuyTicket(game.address)}>Buy Ticket</Button>
              )}
              {nowInSeconds >= Number(game.data.endTime) && !game.data.ended && (
                // Condition 2: Raffle has ended but winner not selected
                <Button onClick={() => handleEndGame(game.address)}>Reveal Winner</Button>
              )}
              {game.data.ended && game.data.winner && signer?.toString() === game.data.winner.toString() && (
                // Condition 4: Winner can claim prize
                <Button onClick={() => handleClaimPrize(game.address)}>Claim Prize</Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
      <Button onClick={refreshGames}>Refresh Games</Button>
    </div>
  )
}

// Reusable component for a button to initialize a game
function GameButtonInitialize({ onGameCreated }: { onGameCreated: () => void }) {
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
    onGameCreated(); // Call the refresh function after a new game is created
  }

  return (
    <AppModal
      title="Create Game"
      submit={handleSubmit}
      submitDisabled={!formData.ticketPrice || !formData.endTime}
      submitLabel='Create Raffle'
    >
      <div className="flex flex-col gap-4">
        <div>
          <Label htmlFor="ticketPrice">Ticket price in lamports</Label>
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

export function GameButtonInitializeOld() {
  return <CreateGame />

  // const mutationInitialize = useDeraffleInitializeMutation()

  return (
    <Button
    // onClick={() => mutationInitialize.mutateAsync()} disabled={mutationInitialize.isPending}
    >
      Create Game
      {/* {mutationInitialize.isPending && '...'} */}
    </Button>
  )
}

export function CreateGame() {
  const signer = useWalletUiSigner()
  const client = useWalletUi().client

  const [formData, setFormData] = useState({
    ticketPrice: '',
    endTime: '',
  })

  const handleSubmit = async () => {
    const endTimeSeconds = Math.round(new Date(formData.endTime).getTime() / 1000)

    const randomID = generateRandomAlphanumeric(5);
    console.log('Random ID:', randomID, formData.ticketPrice);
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
      <div className="create-game-modal">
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
          <Label htmlFor="endTime">End Time (atleast 2 min in future) </Label>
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

export function DeraffleProgram() {
  const { client } = useWalletUi();
  const signer = useWalletUiSigner()

  const programId = useDeraffleProgramId();
  const [games, setGames] = useState<Array<{ address: Address, data: Game }>>([]);
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    refreshGames();
    // getBalance(); // Fetch balance on initial load
  }, [signer]);


  const refreshGames = async () => {
    const fetchedGames = await getGameAccounts(client, programId);
    setGames(fetchedGames);
  };

  // const getBalance = async () => {
  //   if (wallet?.publicKey) {
  //     const balanceInLamports = await connection.getBalance(wallet.publicKey);
  //     setBalance(balanceInLamports / LAMPORTS_PER_SOL);
  //   } else {
  //     setBalance(null);
  //   }
  // };


  return (
    <div className="p-8">
      <div className="flex flex-row justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">DeRaffle</h2>
        <div className="flex items-center gap-2">
          <GameButtonInitialize onGameCreated={refreshGames} />
          <Button onClick={refreshGames}>Refresh</Button>
        </div>
      </div>
      <div className="text-center my-4">
        {/* <h3 className="text-xl font-medium">Wallet Balance: {balance !== null ? `${balance.toFixed(4)} SOL` : 'N/A'}</h3> */}
      </div>
      <GameList />
      {/* <GameList games={games} refreshGames={refreshGames} /> */}
    </div>
  );
}
