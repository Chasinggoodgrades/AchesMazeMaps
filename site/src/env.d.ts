interface ImportMetaEnv {
  /** "owner/name" of the repo on GitHub, or "" when built elsewhere. */
  readonly VITE_REPO: string;
  /** Where the server in ../server is, from .env. Empty while there is none. */
  readonly VITE_TIMES?: string;
}
