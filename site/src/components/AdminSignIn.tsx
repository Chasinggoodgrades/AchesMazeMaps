import { type FormEvent, useState } from "react";
import { isSignedIn, signIn, signOut } from "../data/server.ts";
import { ErrorCard } from "./ErrorCard.tsx";

/** At #admin, which nothing links to. Once signed in, the times of each map have a button to delete them. */
export function AdminSignIn() {
  const [isIn, setIsIn] = useState(isSignedIn);
  const [problem, setProblem] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProblem("");
    try {
      await signIn(String(new FormData(event.currentTarget).get("password")));
      setIsIn(true);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    }
  }

  if (isIn) {
    return (
      <div className="row">
        <span>You're signed in until you close this tab. Open the times of a map to delete one.</span>
        <button
          type="button"
          onClick={() => {
            signOut();
            setIsIn(false);
          }}
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <form className="row" onSubmit={submit}>
      <input name="password" type="password" placeholder="Admin password" aria-label="Admin password" autoComplete="current-password" required />
      <button type="submit">Sign in</button>
      {problem && <ErrorCard title="Not signed in">{problem}</ErrorCard>}
    </form>
  );
}
