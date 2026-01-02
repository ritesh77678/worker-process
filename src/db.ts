import { pool } from "./pool.js";

export async function saveContentVersion(
  id: string,
  snapShort: any,
  message: string,
  contentId: string,
  nodeId: string,
  documentVersionId: string
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `
      INSERT INTO content_version (id, "snapShot", message, "contentId")
      VALUES ($1, $2, $3, $4)
      `,
      [id, JSON.stringify(snapShort), message, contentId]
    );

    await client.query(
      `
      UPDATE document_version_nodes
      SET "content" = $1
      WHERE "nodeId" = $2 and "documentVersionId" = $3
      `,
      [JSON.stringify(snapShort), nodeId, documentVersionId]
    );

    await client.query(
      `
      DELETE FROM content_version
      WHERE id NOT IN (
        SELECT id
        FROM content_version
        WHERE "contentId" = $1
        ORDER BY "createdAt" DESC
        LIMIT 5
      )
      AND "contentId" = $1
      `,
      [contentId]
    );

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
