use anchor_lang::prelude::*;

// Error codes
#[error_code]
pub enum GameError {
    #[msg("Game has already ended")]
    GameEnded,
    #[msg("Unauthorized access")]
    Unauthorized,
    #[msg("Invalid amount")]
    InvalidAmount,
    #[msg("Invalid end time, must be at least 2 minutes in the future")]
    InvalidEndTime,
    #[msg("No participants in game")]
    NoParticipants,
    #[msg("Winner account missing")]
    WinnerAccountMissing,
    #[msg("Custom error message")]
    CustomError,
    #[msg("No winner selected")]
    NoWinner,
    #[msg("Caller is not the winner")]
    NotWinner,
}