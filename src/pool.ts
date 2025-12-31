import { Pool } from "pg";

export const pool = new Pool({
    connectionString: process.env.DATABASE_URL || "postgresql://ritesh:ritesh@localhost:5432/knowledgebase"
});
