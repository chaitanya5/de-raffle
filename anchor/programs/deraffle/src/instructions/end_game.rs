use anchor_lang::prelude::*;
use anchor_lang::solana_program::clock::Clock;

use crate::errors::*;
use crate::events::*;
use crate::states::*;

#[derive(Accounts)]
pub struct EndGame<'info> {
    #[account(
        mut,
        constraint = !game.ended @ GameError::GameEnded,
        constraint = game.total_tickets > 1 @ GameError::NoParticipants,
    )]
    pub game: Account<'info, Game>,
    pub system_program: Program<'info, System>,
}

// End the game and pick a winner
pub fn game_end(ctx: Context<EndGame>) -> Result<()> {
    let game = &mut ctx.accounts.game;

    // Get current slot and timestamp for randomness
    let clock = Clock::get()?;
    // Generate random number between 1-10
    let random_seed = clock.slot as u32 + clock.unix_timestamp as u32;
    let random_number = random_seed % game.total_tickets;
    msg!("Generated random number: {}", random_number);

    let winner_index = random_number;
    let winner = game.participants[winner_index as usize];
    game.winner = Some(winner);
    game.end_time = clock.unix_timestamp;
    game.ended = true;
    
    // Calculate prize amount (total SOL collected)
    let prize_amount = game.ticket_price * game.total_tickets as u64;
    game.prize_amount = prize_amount;

    emit!(GameEnded {
        game: game.key(),
        total_tickets: game.total_tickets,
        prize_amount,
        timestamp: Clock::get()?.unix_timestamp
    });

    Ok(())
}

// Helper function to pick random winner
// fn pick_random_winner(total_tickets: u32) -> u32 {
//     let recent_blockhash = ctx.accounts.clock.recent_blockhash;
//     // let recent_blockhash = Clock::get()?.unix_timestamp as u64;
//     let random_seed = recent_blockhash.as_ref()[..8].try_into().unwrap();
//     let winner_index = u32::from_le_bytes(random_seed) % total_tickets;
//     winner_index
//     // let mut rng = rand::rng();
//     // rng.random_range(0..total_tickets)
// }
