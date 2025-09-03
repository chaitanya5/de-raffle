use anchor_lang::prelude::*;
use anchor_lang::system_program;

use crate::errors::*;
use crate::events::*;
use crate::states::*;

#[derive(Accounts)]
pub struct BuyTicket<'info> {
    #[account(mut)]
    pub buyer: Signer<'info>,
    #[account(
        mut,
        constraint = !game.ended @ GameError::GameEnded,
        constraint = game.ticket_price > 0 @ GameError::InvalidAmount,
    )]
    pub game: Account<'info, Game>,
    pub system_program: Program<'info, System>,
}

// Buy a ticket
pub fn ticket_buy(ctx: Context<BuyTicket>) -> Result<()> {
    let game = &mut ctx.accounts.game;
    let buyer = &ctx.accounts.buyer;

    // Verify correct payment amount
    let lamports_required = game.ticket_price;

    // Transfer SOL from buyer to game account
    let cpi_context = CpiContext::new(
        ctx.accounts.system_program.to_account_info(),
        system_program::Transfer {
            from: buyer.to_account_info(),
            to: game.to_account_info(),
        },
    );
    system_program::transfer(cpi_context, lamports_required)?;

    // Update game state
    game.total_tickets += 1;
    game.participants.push(buyer.key());
    game.prize_amount += lamports_required;

    emit!(TicketSold {
        game: game.key(),
        buyer: buyer.key(),
        ticket_number: game.total_tickets,
        timestamp: Clock::get()?.unix_timestamp
    });

    Ok(())
}
