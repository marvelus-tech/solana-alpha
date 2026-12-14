use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token::{self, Mint, Token, TokenAccount, TransferChecked};

declare_id!("B1qube1pAtQM3PAoXYMQERnHp59Tcg5YXknJnq52Ytez");

pub const STUDY_SEED: &[u8] = b"study";

#[program]
pub mod trustfund {
    use super::*;

    pub fn create_study(
        ctx: Context<CreateStudy>,
        study_id: [u8; 16],
        expected_amount: u64,
    ) -> Result<()> {
        require!(expected_amount > 0, TrustfundError::InvalidAmount);

        let study = &mut ctx.accounts.study;
        study.brand = ctx.accounts.brand.key();
        study.study_id = study_id;
        study.usdc_mint = ctx.accounts.usdc_mint.key();
        study.expected_amount = expected_amount;
        study.funded_amount = 0;
        study.bump = ctx.bumps.study;

        emit!(StudyCreated {
            study: study.key(),
            vault: ctx.accounts.study_vault.key(),
            brand: study.brand,
            expected_amount,
        });

        Ok(())
    }

    pub fn fund_study(ctx: Context<FundStudy>, amount: u64) -> Result<()> {
        let study = &mut ctx.accounts.study;

        require_keys_eq!(
            ctx.accounts.usdc_mint.key(),
            study.usdc_mint,
            TrustfundError::WrongMint
        );
        require_keys_eq!(
            ctx.accounts.brand.key(),
            study.brand,
            TrustfundError::InvalidBrand
        );
        require!(amount > 0, TrustfundError::InvalidAmount);

        let new_total = study
            .funded_amount
            .checked_add(amount)
            .ok_or(TrustfundError::Overflow)?;
        require!(
            new_total <= study.expected_amount,
            TrustfundError::Overpayment
        );

        let decimals = ctx.accounts.usdc_mint.decimals;

        token::transfer_checked(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                TransferChecked {
                    from: ctx.accounts.brand_usdc.to_account_info(),
                    mint: ctx.accounts.usdc_mint.to_account_info(),
                    to: ctx.accounts.study_vault.to_account_info(),
                    authority: ctx.accounts.brand.to_account_info(),
                },
            ),
            amount,
            decimals,
        )?;

        study.funded_amount = new_total;

        emit!(StudyFunded {
            study: study.key(),
            amount,
            funded_amount: study.funded_amount,
        });

        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(study_id: [u8; 16], expected_amount: u64)]
pub struct CreateStudy<'info> {
    #[account(mut)]
    pub brand: Signer<'info>,

    #[account(
        init,
        payer = brand,
        space = 8 + Study::INIT_SPACE,
        seeds = [STUDY_SEED, brand.key().as_ref(), study_id.as_ref()],
        bump
    )]
    pub study: Account<'info, Study>,

    pub usdc_mint: Account<'info, Mint>,

    #[account(
        init,
        payer = brand,
        associated_token::mint = usdc_mint,
        associated_token::authority = study,
    )]
    pub study_vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct FundStudy<'info> {
    #[account(mut)]
    pub brand: Signer<'info>,

    #[account(
        mut,
        seeds = [STUDY_SEED, brand.key().as_ref(), study.study_id.as_ref()],
        bump = study.bump,
        has_one = brand @ TrustfundError::InvalidBrand,
        has_one = usdc_mint @ TrustfundError::WrongMint,
    )]
    pub study: Account<'info, Study>,

    pub usdc_mint: Account<'info, Mint>,

    #[account(
        mut,
        associated_token::mint = usdc_mint,
        associated_token::authority = brand,
    )]
    pub brand_usdc: Account<'info, TokenAccount>,

    #[account(
        mut,
        associated_token::mint = usdc_mint,
        associated_token::authority = study,
    )]
    pub study_vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[account]
#[derive(InitSpace)]
pub struct Study {
    pub brand: Pubkey,
    pub study_id: [u8; 16],
    pub usdc_mint: Pubkey,
    pub expected_amount: u64,
    pub funded_amount: u64,
    pub bump: u8,
}

#[event]
pub struct StudyCreated {
    pub study: Pubkey,
    pub vault: Pubkey,
    pub brand: Pubkey,
    pub expected_amount: u64,
}

#[event]
pub struct StudyFunded {
    pub study: Pubkey,
    pub amount: u64,
    pub funded_amount: u64,
}

#[error_code]
pub enum TrustfundError {
    #[msg("USDC mint does not match study")]
    WrongMint,
    #[msg("Only the study brand wallet may fund")]
    InvalidBrand,
    #[msg("Deposit amount must be positive")]
    InvalidAmount,
    #[msg("Deposit would exceed expected study funding")]
    Overpayment,
    #[msg("Amount overflow")]
    Overflow,
    #[msg("Full expected deposit not received")]
    Underpayment,
}