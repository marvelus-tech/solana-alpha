use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token::{self, Mint, Token, TokenAccount, TransferChecked};

declare_id!("B1qube1pAtQM3PAoXYMQERnHp59Tcg5YXknJnq52Ytez");

pub const STUDY_SEED: &[u8] = b"study";
pub const PLATFORM_FEE_SEED: &[u8] = b"platform_fee";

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

    /// Brand approves a tester payout: gross USDC leaves study vault; platform fee to fee vault PDA.
    pub fn approve_payout(
        ctx: Context<ApprovePayout>,
        payout_amount: u64,
        platform_fee_bps: u16,
    ) -> Result<()> {
        require!(
            platform_fee_bps <= 10_000,
            TrustfundError::InvalidFeeBps
        );
        require!(payout_amount > 0, TrustfundError::InvalidAmount);
        require_keys_eq!(
            ctx.accounts.brand.key(),
            ctx.accounts.study.brand,
            TrustfundError::InvalidBrand
        );
        require_keys_eq!(
            ctx.accounts.usdc_mint.key(),
            ctx.accounts.study.usdc_mint,
            TrustfundError::WrongMint
        );

        let fee_amount = payout_amount
            .checked_mul(platform_fee_bps as u64)
            .ok_or(TrustfundError::Overflow)?
            .checked_div(10_000)
            .ok_or(TrustfundError::Overflow)?;
        let tester_amount = payout_amount
            .checked_sub(fee_amount)
            .ok_or(TrustfundError::Overflow)?;

        require!(
            ctx.accounts.study_vault.amount >= payout_amount,
            TrustfundError::InsufficientVault
        );

        let decimals = ctx.accounts.usdc_mint.decimals;
        let study = &ctx.accounts.study;
        let signer_seeds: &[&[&[u8]]] = &[&[
            STUDY_SEED,
            study.brand.as_ref(),
            study.study_id.as_ref(),
            &[study.bump],
        ]];

        if tester_amount > 0 {
            token::transfer_checked(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.to_account_info(),
                    TransferChecked {
                        from: ctx.accounts.study_vault.to_account_info(),
                        mint: ctx.accounts.usdc_mint.to_account_info(),
                        to: ctx.accounts.tester_usdc.to_account_info(),
                        authority: ctx.accounts.study.to_account_info(),
                    },
                    signer_seeds,
                ),
                tester_amount,
                decimals,
            )?;
        }

        if fee_amount > 0 {
            token::transfer_checked(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.to_account_info(),
                    TransferChecked {
                        from: ctx.accounts.study_vault.to_account_info(),
                        mint: ctx.accounts.usdc_mint.to_account_info(),
                        to: ctx.accounts.platform_fee_vault.to_account_info(),
                        authority: ctx.accounts.study.to_account_info(),
                    },
                    signer_seeds,
                ),
                fee_amount,
                decimals,
            )?;
        }

        emit!(PayoutApproved {
            study: ctx.accounts.study.key(),
            brand: ctx.accounts.brand.key(),
            tester: ctx.accounts.tester.key(),
            gross_amount: payout_amount,
            tester_amount,
            fee_amount,
            platform_fee_vault: ctx.accounts.platform_fee_vault.key(),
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

#[derive(Accounts)]
pub struct ApprovePayout<'info> {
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
        associated_token::authority = study,
    )]
    pub study_vault: Account<'info, TokenAccount>,

    /// CHECK: Tester wallet receiving net payout (ATA derived in client)
    pub tester: UncheckedAccount<'info>,

    #[account(
        init_if_needed,
        payer = brand,
        associated_token::mint = usdc_mint,
        associated_token::authority = tester,
    )]
    pub tester_usdc: Account<'info, TokenAccount>,

    /// CHECK: PDA authority for platform fee vault (no data account)
    #[account(
        seeds = [PLATFORM_FEE_SEED, usdc_mint.key().as_ref()],
        bump,
    )]
    pub platform_fee_authority: UncheckedAccount<'info>,

    #[account(
        init_if_needed,
        payer = brand,
        associated_token::mint = usdc_mint,
        associated_token::authority = platform_fee_authority,
    )]
    pub platform_fee_vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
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

#[event]
pub struct PayoutApproved {
    pub study: Pubkey,
    pub brand: Pubkey,
    pub tester: Pubkey,
    pub gross_amount: u64,
    pub tester_amount: u64,
    pub fee_amount: u64,
    pub platform_fee_vault: Pubkey,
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
    #[msg("Study vault does not have enough USDC for this payout")]
    InsufficientVault,
    #[msg("Platform fee bps must be <= 10000")]
    InvalidFeeBps,
}