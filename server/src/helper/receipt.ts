import type { PoolConnection, RowDataPacket } from "mysql2/promise";

interface MaxSeqRow extends RowDataPacket {
    last_seq: number | null;
}

/**
 * Generates sequential daily receipt numbers (e.g., SE-20261209-0001)
 * safely inside a database transaction.
 */
export async function generateReceiptNumber(
    connection: PoolConnection,
    paidAt: Date = new Date(),
): Promise<string> {
    const year = paidAt.getFullYear();
    const month = String(paidAt.getMonth() + 1).padStart(2, "0");
    const day = String(paidAt.getDate()).padStart(2, "0");
    const dateToken = `${year}${month}${day}`;
    const prefix = `SE-${dateToken}-`;

    const [rows] = await connection.query<MaxSeqRow[]>(
        `SELECT MAX(CAST(SUBSTRING_INDEX(receipt_number, '-', -1) AS UNSIGNED)) AS last_seq
         FROM payments
         WHERE receipt_number LIKE ?
         FOR UPDATE`,
        [`${prefix}%`],
    );

    const nextSeq = (rows[0]?.last_seq ?? 0) + 1;
    return `${prefix}${String(nextSeq).padStart(4, "0")}`;
}
