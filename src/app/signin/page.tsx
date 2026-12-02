import { SignInCard } from "./sign-in-card";

export default async function SignIn({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <SignInCard error={error} />;
}
