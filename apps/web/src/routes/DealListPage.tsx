import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ApiError, apiGet } from "../api/client";
import type { Deal } from "../deals/Deal";

export function DealListPage() {
  const [searchParams] = useSearchParams();
  const contactId = searchParams.get("contactId");
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [deals, setDeals] = useState<Deal[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const path = contactId ? `/deals?contactId=${contactId}` : "/deals";

    apiGet<Deal[]>(path)
      .then((result) => {
        if (active) {
          setDeals(result);
          setStatus("ready");
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Something went wrong. Try again.",
          );
          setStatus("error");
        }
      });

    return () => {
      active = false;
    };
  }, [contactId]);

  if (status === "loading") {
    return <p className="p-4">Loading…</p>;
  }

  if (status === "error") {
    return (
      <p role="alert" className="alert alert-error">
        {error}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Deals</h1>
        {contactId && (
          <Link
            to={`/deals/new?contactId=${contactId}`}
            className="btn btn-primary btn-sm"
          >
            New deal
          </Link>
        )}
      </div>
      <ul className="menu w-full rounded-box bg-base-100 p-0">
        {deals.map((deal) => (
          <li key={deal.id}>
            <Link to={`/deals/${deal.id}`}>{deal.title}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
