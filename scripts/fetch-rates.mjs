import { writeFile } from "node:fs/promises";

const codes = ["USD", "EUR", "GBP", "CAD", "AUD", "INR", "BRL", "JPY"];
const fallback = { USD: 1, EUR: 0.92, GBP: 0.79, CAD: 1.36, AUD: 1.52, INR: 84, BRL: 5.4, JPY: 150 };
const out = "src/data/rates.json";

try {
  const response = await fetch("https://open.er-api.com/v6/latest/USD", {
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (data.result !== "success" || !data.rates) throw new Error("Unexpected rates response");

  const rates = Object.fromEntries(
    codes.map((code) => [code, Number(data.rates[code]) || fallback[code]]),
  );
  rates.USD = 1;

  await writeFile(
    out,
    `${JSON.stringify(
      {
        base: "USD",
        updatedAt: new Date().toISOString(),
        source: "open.er-api.com",
        rates,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
  console.log(`Wrote ${out}`);
} catch (error) {
  console.warn(`Could not fetch exchange rates (${String(error.message || error)}); keeping ${out}.`);
}
