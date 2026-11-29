import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ApiError, apiGet, apiPost } from "../api/client";
import type { Contact } from "../contacts/Contact";
import type { Deal } from "../deals/Deal";
import { DealForm, type DealFormValues } from "../deals/DealForm";

export function DealNewPage() {
  const [searchParams] = useSearchParams();
  const contactId = searchParams.get("contactId");
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [contact, setContact] = useState<Contact | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!contactId) {
      return;
    }

    let active = true;

    apiGet<Contact>(`/contacts/${contactId}`)
      .then((result) => {
        if (active) {
          setContact(result);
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

  async function handleSubmit(values: DealFormValues) {
    const deal = await apiPost<Deal>("/deals", {
      ...values,
      contactId,
    });
    void navigate(`/deals/${deal.id}`, { replace: true });
  }

  if (!contactId) {
    return (
      <p role="alert" className="alert alert-error">
        Missing contact.
      </p>
    );
  }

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

  if (!contact) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">New deal for {contact.name}</h1>
      <DealForm
        initialValues={{ title: "", value: 0, stage: "OPEN", notes: "" }}
        submitLabel="Create"
        onSubmit={handleSubmit}
      />
    </div>
  );
}
