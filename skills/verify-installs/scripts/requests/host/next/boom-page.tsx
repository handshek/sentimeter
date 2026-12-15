import { Suspense } from "react";
import { connection } from "next/server";
// A server render that throws at request time, so Next's real error boundary (app/error.tsx) shows with a digest.
async function Thrower() {
  await connection();
  if (process.env.NODE_ENV) throw new Error("secret boom message");
  return null;
}
export default function Boom() {
  return (
    <Suspense>
      <Thrower />
    </Suspense>
  );
}
