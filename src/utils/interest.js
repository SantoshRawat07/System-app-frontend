const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Month-by-month savings growth.
// monthlyRate: interest for one month (0.014 = 1.4%). capEvery: interest joins the balance every 1 month,
// every 12 months, or never (0 = simple interest). Deposits go in at the end of each month or each year.
export function grow({ initial, monthlyRate, capEvery, deposit, depositEvery, months }) {
  let base = initial, waiting = 0, deposits = 0, interest = 0;
  const rows = [];
  for (let m = 1; m <= months; m++) {
    const earned = base * monthlyRate;
    waiting += earned; interest += earned;
    if (capEvery && m % capEvery === 0) { base += waiting; waiting = 0; }
    const added = m % depositEvery === 0 ? deposit : 0;
    base += added; deposits += added;
    rows.push({ n: m, deposit: added, interest: earned, deposits, accrued: interest, balance: initial + deposits + interest });
  }
  return rows.map((r) => ({ ...r, interest: r2(r.interest), accrued: r2(r.accrued), balance: r2(r.balance) }));
}

// One row per year; a last part-year gets its own row.
export function byYear(rows) {
  const years = [];
  for (let i = 0; i < rows.length; i += 12) {
    const part = rows.slice(i, i + 12), last = part[part.length - 1], before = i ? rows[i - 1].accrued : 0;
    years.push({ ...last, n: i / 12 + 1, deposit: r2(part.reduce((a, r) => a + r.deposit, 0)), interest: r2(last.accrued - before) });
  }
  return years;
}
