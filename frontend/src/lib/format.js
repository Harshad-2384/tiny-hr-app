export const fmtDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '—');
export const inputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
export const lakhs = (n) => `₹${(n / 1e5).toFixed(1)}L`;
export const crore = (n) => `₹${(n / 1e7).toFixed(2)}Cr`;
export const inr = (n) => (n >= 1e7 ? crore(n) : lakhs(n));
