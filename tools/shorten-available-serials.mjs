import { pool, shortSerialCode } from "../app/core/shared.js";

const apply = process.argv.includes("--apply");
const client = await pool.connect();

try {
  await client.query("begin");
  await client.query("lock table product_serials in share row exclusive mode");

  const result = await client.query(
    `select ps.id, ps.product_id, ps.serial_code, ps.status,
            ps.order_id, ps.order_item_id,
            exists (
              select 1
                from order_item_serials ois
               where ois.product_serial_id = ps.id
            ) as linked_to_order
       from product_serials ps
      order by ps.product_id, ps.id
      for update`,
  );

  const soldBefore = new Map(
    result.rows
      .filter((row) => row.status === "sold")
      .map((row) => [Number(row.id), String(row.serial_code)]),
  );
  const occupied = new Set(result.rows.map((row) => String(row.serial_code).toUpperCase()));
  const maximumByProduct = new Map();
  for (const row of result.rows) {
    const suffix = String(row.serial_code || "").match(/(\d+)$/);
    if (!suffix) continue;
    maximumByProduct.set(
      Number(row.product_id),
      Math.max(maximumByProduct.get(Number(row.product_id)) || 0, Number(suffix[1])),
    );
  }

  const changes = [];
  for (const row of result.rows) {
    if (
      row.status !== "available"
      || row.order_id
      || row.order_item_id
      || row.linked_to_order
    ) continue;

    const productId = Number(row.product_id);
    const oldCode = String(row.serial_code);
    const suffix = oldCode.match(/(\d+)$/);
    let sequence = suffix ? Number(suffix[1]) : (maximumByProduct.get(productId) || 0) + 1;
    let candidate = shortSerialCode(productId, sequence);

    occupied.delete(oldCode.toUpperCase());
    while (occupied.has(candidate.toUpperCase())) {
      sequence = (maximumByProduct.get(productId) || sequence) + 1;
      maximumByProduct.set(productId, sequence);
      candidate = shortSerialCode(productId, sequence);
    }
    occupied.add(candidate.toUpperCase());
    maximumByProduct.set(productId, Math.max(maximumByProduct.get(productId) || 0, sequence));

    if (candidate === oldCode) continue;
    await client.query(
      `update product_serials
          set serial_code = $1, updated_at = now()
        where id = $2 and status = 'available'`,
      [candidate, row.id],
    );
    changes.push({ id: row.id, oldCode, newCode: candidate });
  }

  const soldAfter = await client.query(
    `select id, serial_code
       from product_serials
      where status = 'sold'
      order by id`,
  );
  if (
    soldAfter.rows.length !== soldBefore.size
    || soldAfter.rows.some((row) => soldBefore.get(Number(row.id)) !== String(row.serial_code))
  ) {
    throw new Error("Safety check failed: sold SN values changed");
  }

  if (apply) {
    await client.query("commit");
  } else {
    await client.query("rollback");
  }

  console.log(`${apply ? "Applied" : "Dry run"}: ${changes.length} available SN changes`);
  for (const change of changes.slice(0, 10)) {
    console.log(`${change.oldCode} -> ${change.newCode}`);
  }
  if (changes.length > 10) console.log(`...and ${changes.length - 10} more`);
} catch (error) {
  await client.query("rollback");
  throw error;
} finally {
  client.release();
  await pool.end();
}
