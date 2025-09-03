use anchor_lang::prelude::*;
use anchor_lang::solana_program::clock::Clock;

use crate::errors::*;
use crate::events::*;
use crate::states::*;

#[derive(Accounts)]
pub struct ClaimPrize<'info> {
    #[account(mut)]
    pub winner: Signer<'info>,
    #[account(
        mut,
        constraint = game.ended @ GameError::GameEnded
    )]
    pub game: Account<'info, Game>,
    pub system_program: Program<'info, System>,
}

pub fn claim_prize(ctx: Context<ClaimPrize>) -> Result<()> {
    let game = &mut ctx.accounts.game;
    let winner = &ctx.accounts.winner;

    // Ensure the caller is the winner
    let winner_pubkey = game.winner.ok_or(GameError::NoWinner)?;
    require!(winner.key() == winner_pubkey, GameError::NotWinner);

    // Transfer prize to winner
    if game.prize_amount > 0 {
        let winner_account_info = ctx.accounts.winner.to_account_info();

        **game.to_account_info().try_borrow_mut_lamports()? -= game.prize_amount;
        **winner_account_info.try_borrow_mut_lamports()? += game.prize_amount;
    }

    game.claimed = true;

    emit!(PrizeClaimed {
        game: game.key(),
        winner: winner.key(),
        total_tickets: game.total_tickets,
        prize_amount: game.prize_amount,
        timestamp: Clock::get()?.unix_timestamp
    });

    Ok(())
}