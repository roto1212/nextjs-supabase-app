import { Suspense } from "react";

import { createClient } from "@/lib/supabase/server";

interface Instrument {
    id: number;
    name: string;
}

async function InstrumentsData() {
    const supabase = await createClient();
    const { data, error } = await supabase.from("instruments").select("id, name").order("id");

    if (error) {
        return <p className="text-red-600">Error loading instruments: {error.message}</p>;
    }

    const instruments = (data ?? []) as Instrument[];

    if (instruments.length === 0) {
        return <p className="text-muted-foreground">No instruments found.</p>;
    }

    return (
        <ul className="list-disc space-y-1 pl-6">
            {instruments.map((instrument) => (
                <li key={instrument.id}>{instrument.name}</li>
            ))}
        </ul>
    );
}

export default function InstrumentsPage() {
    return (
        <main className="mx-auto max-w-xl p-8">
            <h1 className="mb-4 text-2xl font-bold">Instruments</h1>
            <Suspense fallback={<p>Loading instruments...</p>}>
                <InstrumentsData />
            </Suspense>
        </main>
    );
}
