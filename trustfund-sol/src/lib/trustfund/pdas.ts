import { PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";

export const STUDY_SEED = Buffer.from("study");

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