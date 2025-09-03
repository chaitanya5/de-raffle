use anchor_lang::prelude::*;

// Events
#[event]
pub struct TicketSold {
    pub game: Pubkey,
    pub buyer: Pubkey,
    pub ticket_number: u32,
    pub timestamp: i64,
}

#[event]
pub struct GameEnded {
    pub game: Pubkey,
    pub prize_amount: u64,
    pub total_tickets: u32,
    pub timestamp: i64,
}

#[event]
pub struct PrizeClaimed {
    pub game: Pubkey,
    pub winner: Pubkey,
    pub total_tickets: u32,
    pub prize_amount: u64,
    pub timestamp: i64,
}