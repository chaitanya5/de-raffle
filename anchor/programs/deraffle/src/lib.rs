#![allow(clippy::result_large_err)]
#![allow(unexpected_cfgs)]

use anchor_lang::prelude::*;

pub mod errors;
pub mod events;
pub mod instructions;
pub mod states;

pub use instructions::*;
pub use states::*;

declare_id!("BcxbvXF1oU6KmhPjUnby33Smez1Ux1AqBuuG1m9L3wnj");

#[program]
pub mod deraffle {
    use super::*;

    pub fn initialize_game(
        ctx: Context<InitializeGame>,
        seed: u16,
        ticket_price: u64,
        end_time: i64,
    ) -> Result<()> {
        game_init(ctx, seed, ticket_price, end_time)
    }

    pub fn buy_ticket(ctx: Context<BuyTicket>) -> Result<()> {
        ticket_buy(ctx)
    }

    pub fn end_game(ctx: Context<EndGame>) -> Result<()> {
        game_end(ctx)
    }

    pub fn prize_claim(ctx: Context<ClaimPrize>) -> Result<()> {
        claim_prize(ctx)
    }
}
