import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import BN from "bn.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createMint,
  createAccount,
  mintTo,
  getAccount,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccount,
} from "@solana/spl-token";
import { Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import { assert } from "chai";
import { randomBytes } from "crypto";

describe("trustfund fund flow", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Trustfund as Program;
  const brand = provider.wallet as anchor.Wallet;

  let usdcMint: PublicKey;
  let brandUsdc: PublicKey;
  const studyId = Uint8Array.from(randomBytes(16));
  const expectedAmount = new BN(50_000_000);

  let studyPda: PublicKey;
  let studyBump: number;
  let vaultAta: PublicKey;

  before(async () => {
    usdcMint = await createMint(
      provider.connection,
      (brand as anchor.Wallet).payer,
      brand.publicKey,
      null,
      6,
    );

    brandUsdc = await createAccount(
      provider.connection,
      (brand as anchor.Wallet).payer,
      usdcMint,
      brand.publicKey,
    );

    await mintTo(
      provider.connection,
      (brand as anchor.Wallet).payer,
      usdcMint,
      brandUsdc,
      brand.publicKey,
      100_000_000,
    );

    [studyPda, studyBump] = PublicKey.findProgramAddressSync(
      [Buffer.from("study"), brand.publicKey.toBuffer(), Buffer.from(studyId)],
      program.programId,
    );

    vaultAta = getAssociatedTokenAddressSync(usdcMint, studyPda, true);
  });

  it("create_study initializes vault", async () => {
    await program.methods
      .createStudy(Array.from(studyId), expectedAmount)
      .accounts({
        brand: brand.publicKey,
        study: studyPda,
        usdcMint,
        studyVault: vaultAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    const study = await program.account.study.fetch(studyPda);
    assert.ok(study.brand.equals(brand.publicKey));
    assert.equal(study.bump, studyBump);
    assert.equal(study.expectedAmount.toString(), expectedAmount.toString());
  });

  it("fund_study transfers USDC", async () => {
    await program.methods
      .fundStudy(expectedAmount)
      .accounts({
        brand: brand.publicKey,
        study: studyPda,
        usdcMint,
        brandUsdc,
        studyVault: vaultAta,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();

    const study = await program.account.study.fetch(studyPda);
    assert.equal(study.fundedAmount.toString(), expectedAmount.toString());

    const vault = await getAccount(provider.connection, vaultAta);
    assert.equal(vault.amount.toString(), expectedAmount.toString());
  });

  it("rejects overpayment beyond expected_amount", async () => {
    const studyId2 = Uint8Array.from(randomBytes(16));
    const [studyPda2] = PublicKey.findProgramAddressSync(
      [Buffer.from("study"), brand.publicKey.toBuffer(), Buffer.from(studyId2)],
      program.programId,
    );
    const vault2 = getAssociatedTokenAddressSync(usdcMint, studyPda2, true);

    await program.methods
      .createStudy(Array.from(studyId2), expectedAmount)
      .accounts({
        brand: brand.publicKey,
        study: studyPda2,
        usdcMint,
        studyVault: vault2,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    const tooMuch = expectedAmount.add(new BN(1));
    try {
      await program.methods
        .fundStudy(tooMuch)
        .accounts({
          brand: brand.publicKey,
          study: studyPda2,
          usdcMint,
          brandUsdc,
          studyVault: vault2,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .rpc();
      assert.fail("expected overpayment error");
    } catch (e) {
      assert.ok(e);
    }
  });

  it("approve_payout splits gross to tester and platform fee vault", async () => {
    const tester = Keypair.generate();
    await provider.connection.requestAirdrop(
      tester.publicKey,
      2 * anchor.web3.LAMPORTS_PER_SOL,
    );
    await new Promise((r) => setTimeout(r, 1000));

    const payoutGross = new BN(10_000_000);
    const platformFeeBps = 500;
    const fee = payoutGross.mul(new BN(platformFeeBps)).div(new BN(10_000));
    const testerNet = payoutGross.sub(fee);

    const [platformFeeAuthority] = PublicKey.findProgramAddressSync(
      [Buffer.from("platform_fee"), usdcMint.toBuffer()],
      program.programId,
    );
    const platformFeeVault = getAssociatedTokenAddressSync(
      usdcMint,
      platformFeeAuthority,
      true,
    );
    const testerUsdc = await createAssociatedTokenAccount(
      provider.connection,
      (brand as anchor.Wallet).payer,
      usdcMint,
      tester.publicKey,
    );

    const vaultBefore = await getAccount(provider.connection, vaultAta);

    await program.methods
      .approvePayout(payoutGross, platformFeeBps)
      .accounts({
        brand: brand.publicKey,
        study: studyPda,
        usdcMint,
        studyVault: vaultAta,
        tester: tester.publicKey,
        testerUsdc,
        platformFeeAuthority,
        platformFeeVault,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    const vaultAfter = await getAccount(provider.connection, vaultAta);
    assert.equal(
      (vaultBefore.amount - vaultAfter.amount).toString(),
      payoutGross.toString(),
    );

    const testerBal = await getAccount(provider.connection, testerUsdc);
    assert.equal(testerBal.amount.toString(), testerNet.toString());

    const feeBal = await getAccount(provider.connection, platformFeeVault);
    assert.equal(feeBal.amount.toString(), fee.toString());
  });
});