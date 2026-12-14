import { PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";

export const STUDY_SEED = Buffer.from("study");
export const PLATFORM_FEE_SEED = Buffer.from("platform_fee");

export function getTrustfundProgramId(programId: string): PublicKey {
  return new PublicKey(programId);
}

export function findStudyPda(
  programId: PublicKey,
  brand: PublicKey,
  chainStudyId: Uint8Array,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [STUDY_SEED, brand.toBuffer(), Buffer.from(chainStudyId)],
    programId,
  );
}

export function findStudyVaultAta(
  usdcMint: PublicKey,
  studyPda: PublicKey,
): PublicKey {
  return getAssociatedTokenAddressSync(usdcMint, studyPda, true);
}

export function findPlatformFeeAuthority(
  programId: PublicKey,
  usdcMint: PublicKey,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [PLATFORM_FEE_SEED, usdcMint.toBuffer()],
    programId,
  );
}

export function findPlatformFeeVaultAta(
  usdcMint: PublicKey,
  platformFeeAuthority: PublicKey,
): PublicKey {
  return getAssociatedTokenAddressSync(usdcMint, platformFeeAuthority, true);
}