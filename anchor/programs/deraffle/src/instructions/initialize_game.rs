use anchor_lang::prelude::*;

use crate::errors::*;
use crate::states::*;

#[derive(Accounts)]
#[instruction(seed: u16, ticket_price: u64)]
pub struct InitializeGame<'info> {
    #[account(mut)]
    pub organizer: Signer<'info>,
    #[account(
        init,
        payer = organizer,
        // space = size_of::<Game>() + 8,
        space = 8 + Game::MAX_SIZE,
        seeds = [RAFFLE_SEED.as_bytes(), &seed.to_le_bytes(), organizer.key().as_ref()],
        bump,
        constraint = ticket_price > 0 @ GameError::InvalidAmount,
    )]
    pub game: Account<'info, Game>,
    pub system_program: Program<'info, System>,
}

pub fn game_init(ctx: Context<InitializeGame>, seed: u16, ticket_price: u64, end_time: i64) -> Result<()> {
    // require!(ticket_price > 0, GameError::InvalidAmount);
    msg!("Game init ticket_price: {}", ticket_price);
    let clock = Clock::get()?;
    require!(end_time > clock.unix_timestamp + 120, GameError::InvalidEndTime);
    let game = &mut ctx.accounts.game;
    game.organizer = ctx.accounts.organizer.key();
    game.seed = seed;
    game.ticket_price = ticket_price;
    game.prize_amount = 0;
    game.total_tickets = 0;
    game.end_time = end_time;
    game.ended = false;
    game.claimed = false;
    game.winner = None;
    game.bump = ctx.bumps.game;
    Ok(())
}
