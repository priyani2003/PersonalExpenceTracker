import { SQLiteDatabase } from 'expo-sqlite';

// 1. Initialize the database and create the expenses table
export async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL
    );
  `);
}

// 2. CREATE: Add a new expense
export async function addExpense(
  db: SQLiteDatabase,
  title: string,
  amount: number,
  category: string
) {
  const date = new Date().toISOString().split('T')[0];

  const result = await db.runAsync(
    'INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)',
    title,
    amount,
    category,
    date
  );

  return result.lastInsertRowId;
}

// 3. READ: Get expenses using category and title search
export async function getFilteredExpenses(
  db: SQLiteDatabase,
  selectedFilter: string,
  searchQuery: string
) {
  let sql = 'SELECT * FROM expenses WHERE 1 = 1';
  const params: (string | number)[] = [];

  if (selectedFilter !== 'All') {
    sql += ' AND category = ?';
    params.push(selectedFilter);
  }

  if (searchQuery.trim() !== '') {
    sql += ' AND title LIKE ?';
    params.push(`%${searchQuery.trim()}%`);
  }

  sql += ' ORDER BY id DESC';

  return await db.getAllAsync<{
    id: number;
    title: string;
    amount: number;
    category: string;
    date: string;
  }>(sql, ...params);
}

// 4. UPDATE: Edit an existing expense
export async function updateExpense(
  db: SQLiteDatabase,
  id: number,
  title: string,
  amount: number,
  category: string
) {
  await db.runAsync(
    'UPDATE expenses SET title = ?, amount = ?, category = ? WHERE id = ?',
    title,
    amount,
    category,
    id
  );
}

// 5. DELETE: Remove an expense
export async function deleteExpense(db: SQLiteDatabase, id: number) {
  await db.runAsync(
    'DELETE FROM expenses WHERE id = ?',
    id
  );
}

// 6. Calculate total expenses
export async function getFilteredTotal(
  db: SQLiteDatabase,
  selectedFilter: string,
  searchQuery: string
) {
  let sql = 'SELECT SUM(amount) AS total FROM expenses WHERE 1 = 1';
  const params: (string | number)[] = [];

  if (selectedFilter !== 'All') {
    sql += ' AND category = ?';
    params.push(selectedFilter);
  }

  if (searchQuery.trim() !== '') {
    sql += ' AND title LIKE ?';
    params.push(`%${searchQuery.trim()}%`);
  }

  const result = await db.getFirstAsync<{ total: number | null }>(
    sql,
    ...params
  );

  return result?.total ?? 0;
}
