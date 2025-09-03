use anchor_lang::prelude::*;

pub const MAX_TICKETS: usize = 5;
pub const RAFFLE_SEED: &str = "RAFFLE_SEED";


#[account]
#[derive(InitSpace)]
// #[account(zero_copy)]
pub struct Game {
    pub organizer: Pubkey,
    pub seed: u16,
    pub ticket_price: u64,
    pub prize_amount: u64,
    pub total_tickets: u32,
    pub end_time: i64,
    pub winner: Option<Pubkey>,
    pub bump: u8,
    #[max_len(MAX_TICKETS)]
    pub participants: Vec<Pubkey>,
    pub ended: bool,
    pub claimed: bool,
}

impl Game {
    // Calculate the maximum size for your account.
    // 8 bytes for the account discriminator.
    // 32 bytes for the organizer Pubkey.
    // 2 bytes for the seed string.
    // 8 bytes for the ticket_price u64.
    // 4 bytes for the total_tickets u32.
    // 1 bytes for the ended bool.
    // 32 bytes for the winner Pubkey.
    // 1 bytes for the bump u8.
    // 4 bytes for the vector's length prefix.
    // (MAX_TICKETS * 32) bytes for the Pubkey elements.
    pub const MAX_SIZE: usize = 8 + 2 + 32 + 2 + 8 + 4 + 1 + 32 + 1 + 4 + (MAX_TICKETS * 32);
}
