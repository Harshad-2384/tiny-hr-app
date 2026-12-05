// Generates the next sequential business ID, e.g. nextId(Employee,'employeeId','PX-',4,1001) -> PX-1043
export async function nextId(Model, field, prefix, pad = 2, start = 1) {
  const last = await Model.findOne({ [field]: new RegExp(`^${prefix}`) }).sort({ [field]: -1 }).select(field).lean();
  const n = last ? parseInt(last[field].slice(prefix.length), 10) + 1 : start;
  return `${prefix}${String(n).padStart(pad, '0')}`;
}
