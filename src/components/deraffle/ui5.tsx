import { useState, useEffect } from 'react';
import { ellipsify, useWalletUi } from '@wallet-ui/react';
import { useWalletUiSigner } from '../solana/use-wallet-ui-signer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AppModal } from '../app-modal';
import { Label } from '@radix-ui/react-label';
import { Address } from 'gill';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { generateRandomAlphanumeric } from '@/lib/utils';
import {
  Game,
  getBuyTicketInstruction,
  getInitializeGameInstructionAsync,
  getEndGameInstruction,
  getPrizeClaimInstruction,
  getGameAccounts,
  useDeraffleProgramId,
  processTransaction,
} from './deraffle-data-access';
import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';

// Reusable component for a button to initialize a game
function GameButtonInitialize({ onGameCreated }: { onGameCreated: () => void }) {
  const signer = useWalletUiSigner();
  const { client } = useWalletUi();
  const [showModal, setShowModal] = useState(false); // State to control modal visibility

  const [formData, setFormData] = useState({ ticketPrice: "", endTime: "" });

  const handleSubmit = async () => {
    if (!signer || !client) {
      console.error("Wallet not connected.");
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
    await processTransaction(signer, client, [ix]);
    setFormData({ ticketPrice: "", endTime: "" });
    setShowModal(false); // Close the modal
    onGameCreated(); // Call the refresh function after a new game is created
  };

  return (
    <>
      <Button onClick={() => setShowModal(true)}>Create Game</Button>
      {showModal && (
        <AppModal
          title="Create Game"
          submit={handleSubmit}
          onClose={() => setShowModal(false)} // Add a close handler to the modal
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
              <Label htmlFor="endTime">End Time (at least 2 min in future)</Label>
              <Input
                id='endTime'
                type="datetime-local"
                value={formData.endTime}
                onChange={(e) => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
              />
            </div>
          </div>
        </AppModal>
      )}
    </>
  );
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
          Tickets Sold: {game.data.participants.length} / {game.data.totalTickets}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <p>Ticket Price: {game.data.ticketPrice.toString()} Lamports</p>
        <p>Ends: {new Date(Number(game.data.endTime) * 1000).toLocaleString()}</p>
        <p className="font-semibold">Time Left: {timeLeft}</p>

        {game.data.ended ? (
          <p className="font-semibold text-green-500">
            Winner: {game.data.winner ? ellipsify(game.data.winner.toString()) : 'N/A'}
          </p>
        ) : (
          <p className="font-semibold text-blue-500">Status: In Progress</p>
        )}

        <div className="flex justify-between mt-4">
          {nowInSeconds < Number(game.data.endTime) && !game.data.ended && (
            <Button onClick={handleBuyTicket}>Buy Ticket</Button>
          )}
          {nowInSeconds >= Number(game.data.endTime) && !game.data.ended && (
            <Button onClick={handleEndGame}>Reveal Winner</Button>
          )}
          {game.data.ended && game.data.winner && signer?.toString() === game.data.winner.toString() && (
            <Button onClick={handleClaimPrize}>Claim Prize</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function GameList({ games, refreshGames }: { games: any[], refreshGames: () => void }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
      {games.map(game => (
        <GameCard key={game.address.toString()} game={game} onUpdate={refreshGames} />
      ))}
    </div>
  );
}

export function DeraffleProgram() {
  const { client } = useWalletUi();
  const programId = useDeraffleProgramId();
  const [games, setGames] = useState<Array<{ address: Address, data: Game }>>([]);
  const { wallet } = useWallet();
  const { connection } = useConnection();
  const [balance, setBalance] = useState<number | null>(null);

  const refreshGames = async () => {
    const fetchedGames = await getGameAccounts(client, programId);
    setGames(fetchedGames);
  };

  const getBalance = async () => {
    if (wallet?.publicKey) {
      const balanceInLamports = await connection.getBalance(wallet.publicKey);
      setBalance(balanceInLamports / LAMPORTS_PER_SOL);
    } else {
      setBalance(null);
    }
  };

  useEffect(() => {
    refreshGames();
    getBalance(); // Fetch balance on initial load
  }, [client, programId, wallet?.publicKey]);

  // Use a listener for real-time balance updates
  useEffect(() => {
    if (wallet?.publicKey) {
      const id = connection.onAccountChange(
        wallet.publicKey,
        (accountInfo) => {
          setBalance(accountInfo.lamports / LAMPORTS_PER_SOL);
        }
      );
      return () => connection.removeAccountChangeListener(id);
    }
  }, [connection, wallet?.publicKey]);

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
        <h3 className="text-xl font-medium">Wallet Balance: {balance !== null ? `${balance.toFixed(4)} SOL` : 'N/A'}</h3>
      </div>
      <GameList games={games} refreshGames={refreshGames} />
    </div>
  );
}