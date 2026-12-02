import "next-auth/jwt";

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
    githubToken?: string;
    login?: string;
  }
}
