import { Suspense } from "react";
import { connection } from "next/server";

async function RequestMarker() {
  await connection();
  return null;
}

// Keep this in the page segment: layout markers do not cover page validation
// during client navigations.
export default function DynamicMetadata() {
  return (
    <Suspense fallback={null}>
      <RequestMarker />
    </Suspense>
  );
}
